"""WeChat article-structure verification service without server-side browsers.

Full rule evaluation (including multi-screen layout measurement and Dark Mode)
runs inside an opaque sandboxed iframe in the user's browser using the
vendored ``verify-article-structure-spec`` browser bundle. When no editor
client is connected over SSE (for example, during pure background Agent runs),
this module runs a pure-Python static subset matching the vendored official
engine without launching Playwright or Chromium on the server.
"""
from __future__ import annotations

import atexit
from collections import OrderedDict, deque
from dataclasses import dataclass, field
import hashlib
import logging
import re
import threading
from time import monotonic
from typing import Any, Callable, Mapping
from uuid import uuid4

from bs4 import BeautifulSoup, Comment, Tag

logger = logging.getLogger(__name__)

OFFICIAL_ENGINE_VERSION = "0.2.31"
OFFICIAL_ENGINE_COMMIT = "5d0902c5b4c208a4f08c05deeeccf22082447847"
OFFICIAL_ENGINE_REPOSITORY = "https://github.com/wechatjs/verify-article-structure-spec"

STATIC_COVERED_RULES: tuple[str, ...] = (
    "opacity",
    "caret-color",
    "text-align",
    "animate-begin",
    "height",
    "nestNodes",
)
STATIC_SKIPPED_RULES: tuple[str, ...] = (
    "width",
    "line-height",
    "height-nodisplay",
    "pre",
    "darkmode",
)

# Official rule messages copied verbatim from cli/engine/rules-text.ts (v0.2.31).
PROPERTY_RULES: dict[str, str] = {
    "font-family": "当前内容使用了自定义字体，移动端可能未预装该字体，实际显示效果可能与预览不一致，请核实（参考文档 #3、字体使用规范）",
    "opacity": "该图片 opacity 值为 0（完全透明），移动端可能无法正常显示，且发布后无法通过后台替换，请确认是否符合预期（参考文档 #1.1 opacity）",
    "caret-color": "光标颜色（caret-color）被设置为透明，可能导致编辑时无法定位光标位置，请确认是否符合预期（参考文档 #1.2 caret-color）",
    "line-height": "当前内容行高（line-height）过小，多行文本可能存在重叠，请核实阅读效果是否正常（参考文档 #1.3 line-height）",
    "text-align": "文本对齐属性使用了 start 或 end，且与外层容器的对齐方式不一致，不同终端解析差异会导致对齐效果不统一，请核实各端显示是否一致（参考文档 #1.6 text-align）",
    "height": "该容器 height 值为 0，可能导致移动端内容显示异常或不可见，请核实是否符合预期（参考文档 #1.5.1 height:0）",
    "width": "当前内容存在特殊排版，可能在不同屏幕下出现居中不一致、宽度差异或溢出问题，请核实显示是否正常（参考文档 #1.4 width）",
    "animate-begin": "该动画 begin 包含 touchstart 触摸事件，但未包含 click 点击事件，PC 端可能无法通过鼠标触发播放，请确认交互是否符合预期（参考文档 #1.7 begin）",
    "height-nodisplay": "内容实际高度超出容器设定的 height 限制，溢出部分可能在移动端被裁切，请核实显示是否正常（参考文档 #1.5.2 内容溢出容器）",
    "line-height-overlapping": "行间距（line-height）设置较小，多行文本可能存在重叠，请核实阅读效果是否正常（参考文档 #1.3 line-height）",
    "nest-level": "当前内容 DOM 嵌套层级较深，存在冗余的重复嵌套结构，可能影响渲染表现，请核实（参考文档 #2.1 嵌套层级限制）",
    "pre": "当前 pre 标签内的内容超出容器宽度，且未启用横向滚动，移动端可能无法完整阅读，请核实显示是否正常（参考文档 #1.8 pre 标签）",
    "darkmode-low-contrast": "文字与背景色对比度太低（参考文档#4.1.1使用对比度适中的颜色）",
    "darkmode-no-gradient": "文字背景尽量不要使用渐变（参考文档#4.1.2如非必要，文字背景尽量不要使用渐变）",
}

_ALLOWED_CLIENT_VIOLATION_KEYS: frozenset[str] = frozenset(
    {
        "opacity",
        "caret-color",
        "line-height",
        "line-height-overlapping",
        "width",
        "height",
        "height-nodisplay",
        "text-align",
        "animate-begin",
        "pre",
        "nestNodes",
        "nest-level",
        "font-family",
        "span-leaf",
        "node-leaf",
        "redundant-node",
        "darkmode-low-contrast",
        "darkmode-no-gradient",
        "darkmode-whitelist",
    }
)
_DARKMODE_KEY_RE = re.compile(r"^darkmode-[a-z0-9-]{1,40}$")

# Client-submitted payload guardrails (untrusted input boundary).
_MAX_CLIENT_VIOLATION_GROUPS = 32
_MAX_CLIENT_ITEMS_PER_GROUP = 100
_MAX_CLIENT_OUTER_HTML_CHARS = 16_000
_MAX_CLIENT_TEXT_CHARS = 500
_MAX_CLIENT_WARN_MSGS = 20
_MAX_CLIENT_WARN_CHARS = 300
_MAX_CLIENT_MEASUREMENTS = 16

# In-memory bounded caches.
_STATIC_CACHE_MAX_ENTRIES = 128
_BROWSER_CACHE_MAX_ENTRIES = 64
_BROWSER_CACHE_TTL_SECONDS = 600.0
_MAX_PENDING_CLIENT_CHECKS = 64

# Static rule engine constants mirroring cli/engine/{dom,paragraph,collect,nest,rules/*}.ts.
_STRIPPED_TAGS: frozenset[str] = frozenset({"script", "iframe", "object", "embed", "link", "meta", "base"})
_BLOCK_ELE_TAGS: frozenset[str] = frozenset(
    {"p", "div", "section", "li", "h1", "h2", "h3", "h4", "h5", "h6", "table", "wx-view"}
)
_CANNOT_SPLIT_CLASSES: tuple[str, ...] = ("js_product_container", "js_blockquote_wrap")
_CANNOT_SPLIT_TAGS: frozenset[str] = frozenset({"blockquote"})
_NO_RENDER_TAGS: frozenset[str] = frozenset(
    {"style", "script", "meta", "link", "title", "head", "noscript", "template"}
)
_MARK_NODE_TAGS: frozenset[str] = frozenset({"mpchecktext", "mptmpchecktext", "mp-pay-preview-filter"})
_BOOKMARK_PREFIX_RE = re.compile(r"^_baidu_bookmark_", re.IGNORECASE)
_SPECIAL_NEST_TAGS_RE = re.compile(
    r"iframe|video|audio|cps|mp|img|animateTransform|hr|path|br|svg|^g$|^a$",
    re.IGNORECASE,
)
_MAX_STYLE_LEVEL = 15

_QUICK_STATIC_RE = re.compile(
    r"\b(?:caret-color|opacity|text-align|height|animate(?:Transform|Motion)?)\b",
    re.IGNORECASE,
)
_EMPTY_BR_ONLY_RE = re.compile(r"^(\s*<br[^>]*?\s*/?>\s*)*$", re.IGNORECASE)
_EMPTY_SPAN_LEAF_RE = re.compile(r"^<span[^>]*\bleaf\b[^>]*>\s*(<br[^>]*>)?\s*</span>$", re.IGNORECASE)
_OPACITY_ZERO_VAL_RE = re.compile(r"^0(?:\.0+)?(?:\s*!important)?$", re.IGNORECASE)
_OPACITY_ZERO_STYLE_RE = re.compile(r"(?:^|;)\s*opacity\s*:\s*0(?:\.0+)?(?:\s*!important)?\s*(?:;|$)", re.IGNORECASE)
_TRANSPARENT_RGBA_RE = re.compile(r"rgba\(0,0,0,0\)", re.IGNORECASE)
_LOGICAL_ALIGN_RE = re.compile(r"^(start|end)$", re.IGNORECASE)
_RTL_RE = re.compile(r"^rtl$", re.IGNORECASE)
_TOUCHSTART_RE = re.compile(r"\btouchstart\b", re.IGNORECASE)
_CLICK_RE = re.compile(r"\bclick\b", re.IGNORECASE)
_HEIGHT_ZERO_RE = re.compile(r"^0(px)?$", re.IGNORECASE)
_INVISIBLE_TEXT_RE = re.compile(r"[\u200b\s]+")
_STYLE_PROP_PATTERNS: dict[str, re.Pattern[str]] = {
    prop: re.compile(rf"(^|;)\s*{re.escape(prop)}\s*:\s*([^;]+)", re.IGNORECASE)
    for prop in ("opacity", "caret-color", "text-align", "direction", "height")
}
_ANIMATE_TAGS: frozenset[str] = frozenset({"animate", "animatetransform", "animatemotion"})


def compute_html_sha256(html: str) -> str:
    return hashlib.sha256((html or "").encode("utf-8", errors="replace")).hexdigest()


def _truncate_text(value: Any, limit: int) -> str:
    text = str(value or "")
    if len(text) <= limit:
        return text
    return text[: max(0, limit - 1)] + "…"


@dataclass(frozen=True)
class ComplianceEngineStatus:
    version: str = OFFICIAL_ENGINE_VERSION
    commit: str = OFFICIAL_ENGINE_COMMIT
    repository: str = OFFICIAL_ENGINE_REPOSITORY
    available: bool = True
    detail: str = ""
    mode: str = "browser"
    skipped_rules: tuple[str, ...] = ()

    def to_dict(self) -> dict[str, Any]:
        return {
            "version": self.version,
            "commit": self.commit,
            "repository": self.repository,
            "available": self.available,
            "detail": self.detail,
            "mode": self.mode,
            "skippedRules": list(self.skipped_rules),
        }


@dataclass(frozen=True)
class ComplianceViolationItem:
    paragraph_index: int | str | None = None
    outer_html: str = ""
    rules: str = ""
    measurements: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "paragraphIndex": self.paragraph_index,
            "outerHTML": self.outer_html,
            "rules": self.rules,
            "measurements": self.measurements,
        }


@dataclass(frozen=True)
class ComplianceViolation:
    key: str
    message: str
    items: list[ComplianceViolationItem] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "key": self.key,
            "message": self.message,
            "items": [item.to_dict() for item in self.items],
        }


@dataclass(frozen=True)
class ComplianceReport:
    """Public compliance report returned by browser or static verification.

    ``is_valid`` is ``None`` when full verification could not complete (for
    example, when only the offline static subset ran and found no static
    violations, or when the checker was unavailable). Consumers must not treat
    ``None`` as a full official pass.
    """

    engine: ComplianceEngineStatus
    is_valid: bool | None
    violations: list[ComplianceViolation] = field(default_factory=list)
    warn_msgs: list[str] = field(default_factory=list)

    @classmethod
    def unavailable(cls, detail: str, *, mode: str = "static") -> "ComplianceReport":
        return cls(
            engine=ComplianceEngineStatus(
                available=False,
                detail=detail,
                mode=mode,
                skipped_rules=STATIC_SKIPPED_RULES if mode == "static" else (),
            ),
            is_valid=None,
        )

    def to_dict(self) -> dict[str, Any]:
        return {
            "engine": self.engine.to_dict(),
            "isValid": self.is_valid,
            "violations": [violation.to_dict() for violation in self.violations],
            "warnMsgs": list(self.warn_msgs),
        }


def _json_safe(value: Any, *, depth: int = 0) -> Any:
    """Retain bounded JSON data returned by the official engine and drop DOM handles."""
    if value is None or isinstance(value, (bool, int, float)):
        return value
    if isinstance(value, str):
        return _truncate_text(value, _MAX_CLIENT_TEXT_CHARS)
    if depth >= 3:
        return _truncate_text(value, _MAX_CLIENT_TEXT_CHARS)
    if isinstance(value, Mapping):
        result: dict[str, Any] = {}
        for key, item in value.items():
            key_str = str(key)
            if key_str == "node":
                continue
            if len(result) >= _MAX_CLIENT_MEASUREMENTS:
                break
            result[_truncate_text(key_str, 64)] = _json_safe(item, depth=depth + 1)
        return result
    if isinstance(value, (list, tuple)):
        return [_json_safe(item, depth=depth + 1) for item in value[:16]]
    return _truncate_text(value, _MAX_CLIENT_TEXT_CHARS)


def _normalize_paragraph_index(value: Any) -> int | str | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value) if value.is_integer() else None
    if isinstance(value, str):
        stripped = value.strip()
        if not stripped or len(stripped) > 24:
            return None
        return stripped
    return None


def _is_allowed_violation_key(key: str) -> bool:
    return key in _ALLOWED_CLIENT_VIOLATION_KEYS or bool(_DARKMODE_KEY_RE.match(key))


def _parse_item(raw: Mapping[str, Any], *, sanitize: bool = False) -> ComplianceViolationItem:
    measurements: dict[str, Any] = {}
    for key, value in raw.items():
        key_str = str(key)
        if key_str in {"paragraphIndex", "outerHTML", "rules", "node"}:
            continue
        if sanitize and len(measurements) >= _MAX_CLIENT_MEASUREMENTS:
            break
        measurements[_truncate_text(key_str, 64) if sanitize else key_str] = _json_safe(value)
    outer_html = str(raw.get("outerHTML") or "")
    rules = str(raw.get("rules") or "")
    if sanitize:
        outer_html = _truncate_text(outer_html, _MAX_CLIENT_OUTER_HTML_CHARS)
        rules = _truncate_text(rules, _MAX_CLIENT_TEXT_CHARS)
    return ComplianceViolationItem(
        paragraph_index=_normalize_paragraph_index(raw.get("paragraphIndex")) if sanitize else raw.get("paragraphIndex"),
        outer_html=outer_html,
        rules=rules,
        measurements=measurements,
    )


def _parse_result(
    raw: Mapping[str, Any],
    *,
    mode: str = "browser",
    detail: str = "",
    sanitize: bool = False,
) -> ComplianceReport:
    invalid_info = raw.get("inValidInfo")
    violations: list[ComplianceViolation] = []
    if isinstance(invalid_info, Mapping):
        for key, entry in invalid_info.items():
            key_str = str(key).strip()
            if not key_str or not isinstance(entry, Mapping):
                continue
            if sanitize and not _is_allowed_violation_key(key_str):
                continue
            raw_items = entry.get("items")
            items: list[ComplianceViolationItem] = []
            if isinstance(raw_items, list):
                source_items = raw_items[:_MAX_CLIENT_ITEMS_PER_GROUP] if sanitize else raw_items
                items = [_parse_item(item, sanitize=sanitize) for item in source_items if isinstance(item, Mapping)]
            message = str(entry.get("violateRules") or entry.get("message") or "")
            if sanitize:
                message = _truncate_text(message, _MAX_CLIENT_TEXT_CHARS)
            violations.append(
                ComplianceViolation(
                    key=key_str,
                    message=message,
                    items=items,
                )
            )
            if sanitize and len(violations) >= _MAX_CLIENT_VIOLATION_GROUPS:
                break
    raw_warns = raw.get("warnMsgs")
    warn_msgs: list[str] = []
    if isinstance(raw_warns, list):
        source_warns = raw_warns[:_MAX_CLIENT_WARN_MSGS] if sanitize else raw_warns
        warn_msgs = [
            _truncate_text(item, _MAX_CLIENT_WARN_CHARS) if sanitize else str(item)
            for item in source_warns
        ]
    return ComplianceReport(
        engine=ComplianceEngineStatus(mode=mode, detail=detail),
        is_valid=bool(raw.get("isValid")) and not violations,
        violations=violations,
        warn_msgs=warn_msgs,
    )


def parse_client_compliance_result(raw: Mapping[str, Any]) -> ComplianceReport:
    """Validate and normalize an untrusted browser-submitted official report."""
    if not isinstance(raw, Mapping):
        raise ValueError("客户端合规检测结果格式无效")
    if not isinstance(raw.get("isValid"), bool):
        raise ValueError("客户端合规检测结果缺少布尔字段 isValid")
    invalid_info = raw.get("inValidInfo")
    if invalid_info is not None and not isinstance(invalid_info, Mapping):
        raise ValueError("客户端合规检测结果 inValidInfo 格式无效")
    return _parse_result(
        raw,
        mode="browser",
        detail="已通过在线用户浏览器沙箱完成微信官方全量规则检测。",
        sanitize=True,
    )


# ---------------------------------------------------------------------------
# Pure-Python static rule engine (mirrors verify-article-structure v0.2.31)
# ---------------------------------------------------------------------------

def _tag_name(node: Any) -> str:
    return node.name.lower() if isinstance(node, Tag) and isinstance(node.name, str) else ""


def _element_children(node: Tag) -> list[Tag]:
    return [child for child in node.contents if isinstance(child, Tag)]


def _attr_str(node: Tag, name: str) -> str | None:
    value = node.attrs.get(name)
    if value is None:
        return None
    if isinstance(value, (list, tuple)):
        return " ".join(str(item) for item in value)
    return str(value)


def _get_inline_style_value(node: Tag, prop_name: str) -> str | None:
    style_str = _attr_str(node, "style")
    if not style_str:
        return None
    pattern = _STYLE_PROP_PATTERNS.get(prop_name)
    if pattern is None:
        pattern = re.compile(rf"(^|;)\s*{re.escape(prop_name)}\s*:\s*([^;]+)", re.IGNORECASE)
    match = pattern.search(style_str)
    return match.group(2).strip() if match else None


def _is_transparent_rgba(value: str | None) -> bool:
    if not value:
        return False
    return bool(_TRANSPARENT_RGBA_RE.search(re.sub(r"\s+", "", value)))


def _is_mark_node(node: Tag) -> bool:
    tag = _tag_name(node)
    if not tag:
        return False
    if tag in _MARK_NODE_TAGS:
        return True
    node_id = _attr_str(node, "id")
    return bool(node_id and _BOOKMARK_PREFIX_RE.match(node_id))


def _inner_html(node: Tag) -> str:
    return "".join(str(child) for child in node.contents)


def _is_empty_paragraph(node: Tag) -> bool:
    html = _inner_html(node).strip()
    return (
        html == ""
        or bool(_EMPTY_BR_ONLY_RE.match(html))
        or bool(_EMPTY_SPAN_LEAF_RE.match(html))
    )


def _clean_outer_html(node: Tag) -> str:
    # We keep blockidx/nest-level metadata in Python dicts keyed by id(node)
    # instead of mutating Tag attributes, so str(node) is already clean.
    return str(node)


def _child_nodes_has_block_ele(element: Tag) -> bool:
    for child in _element_children(element):
        if _tag_name(child) in _BLOCK_ELE_TAGS:
            return True
    return False


def _is_not_split_ele(element: Tag) -> bool:
    class_str = _attr_str(element, "class") or ""
    for cls in _CANNOT_SPLIT_CLASSES:
        if cls in class_str:
            return True
    return _tag_name(element) in _CANNOT_SPLIT_TAGS


def _get_para_list(element: Tag) -> list[Tag]:
    children = _element_children(element)
    if not children:
        return []
    paragraphs: list[Tag] = []
    for child in children:
        tag = _tag_name(child)
        if tag in _NO_RENDER_TAGS:
            continue
        if _is_mark_node(child):
            continue
        if _child_nodes_has_block_ele(child) and not _is_not_split_ele(child):
            paragraphs.extend(_get_para_list(child))
        else:
            paragraphs.append(child)
    return paragraphs


def _contains_node(container: Tag, target: Tag) -> bool:
    cursor: Any = target
    while isinstance(cursor, Tag):
        if cursor is container:
            return True
        cursor = cursor.parent
    return False


def _resolve_paragraph_index(
    node: Tag,
    paragraphs: list[Tag],
    block_idx_map: dict[int, int],
    root: Tag,
) -> int:
    # Priority 1: editor-supplied data-para-index
    cursor: Any = node
    while isinstance(cursor, Tag):
        raw_idx = _attr_str(cursor, "data-para-index")
        if raw_idx is not None and raw_idx != "":
            try:
                return int(raw_idx, 10)
            except ValueError:
                pass
        if cursor is root:
            break
        cursor = cursor.parent

    # Priority 2: stamped data-blockidx verified by containment
    cursor = node
    while isinstance(cursor, Tag):
        stamped = block_idx_map.get(id(cursor))
        if stamped is not None and 0 <= stamped < len(paragraphs):
            if _contains_node(paragraphs[stamped], node):
                return stamped
        if cursor is root:
            break
        cursor = cursor.parent

    # Priority 3: linear containment fallback
    for idx, para in enumerate(paragraphs):
        if _contains_node(para, node):
            return idx
    return -1


def _detect_nested_nodes(root: Tag) -> list[Tag]:
    """Mirror ``deleteNestNode({ root, isTest: true })`` in cli/engine/nest.ts."""
    levels: dict[int, int] = {}
    has_nested: list[Tag] = []

    def walk_depth(node: Tag) -> None:
        parent = node.parent if isinstance(node.parent, Tag) and node is not root else None
        parent_level = levels.get(id(parent), 0) if parent is not None else 0
        level = parent_level + 1 if parent_level else 1
        levels[id(node)] = level
        if level >= _MAX_STYLE_LEVEL:
            has_nested.append(node)
            return
        for child in _element_children(node):
            walk_depth(child)

    levels[id(root)] = 0
    walk_depth(root)
    if not has_nested:
        return []

    will_be_deleted: list[Tag] = []
    seen_deleted: set[int] = set()

    def push_deleted(node: Tag) -> None:
        nid = id(node)
        if nid not in seen_deleted:
            seen_deleted.add(nid)
            will_be_deleted.append(node)

    def parent_tag(node: Tag) -> Tag | None:
        if node is root:
            return None
        return node.parent if isinstance(node.parent, Tag) else None

    for item in has_nested:
        delete_level = _MAX_STYLE_LEVEL - 2
        current = item
        tag_list: list[str] = []
        style_detail_list: list[str] = []
        parent_style_detail_list: list[str] = []

        def parent_has_tag(tag_name: str) -> bool:
            if tag_name not in tag_list:
                tag_list.append(tag_name)
                return False
            return True

        def parent_has_style(style_str: str = "", is_parent_node: bool = False) -> bool:
            all_style = style_str.split(";")
            result = True
            if is_parent_node:
                for segment in all_style:
                    if segment not in parent_style_detail_list:
                        result = False
                        parent_style_detail_list.append(segment)
            else:
                for segment in all_style:
                    if segment not in style_detail_list and segment not in parent_style_detail_list:
                        result = False
                        style_detail_list.append(segment)
            return result

        hit_upward = False
        while delete_level > 0:
            p = parent_tag(current)
            gp = parent_tag(p) if p is not None else None
            gp_children = _element_children(gp) if gp is not None else []
            if p is not None and gp is not None and len(gp_children) == 1:
                node_tag = _tag_name(p)
                node_style = _attr_str(p, "style") or ""
                if not parent_has_tag(node_tag) or not parent_has_style(node_style, True):
                    current = p
                else:
                    if not _SPECIAL_NEST_TAGS_RE.search(node_tag):
                        push_deleted(p)
                        hit_upward = True
                        break
            delete_level -= 1

        if hit_upward:
            continue

        # Downward walk
        stack: list[tuple[Tag, bool]] = [(item, False)]
        while stack:
            down_node, need_empty = stack.pop()
            if need_empty:
                tag_list = []
                style_detail_list = []
            down_children = _element_children(down_node)
            if len(down_children) == 1:
                child = down_children[0]
                child_children = _element_children(child)
                if len(child_children) == 1:
                    grand_child = child_children[0]
                    if len(_element_children(grand_child)) > 0:
                        node_tag = _tag_name(child)
                        node_style = _attr_str(child, "style") or ""
                        if not parent_has_tag(node_tag) or not parent_has_style(node_style, False):
                            stack.append((child, False))
                        elif not _SPECIAL_NEST_TAGS_RE.search(node_tag):
                            push_deleted(child)
                            break
                elif len(child_children) > 1:
                    for sibling in reversed(child_children):
                        stack.append((sibling, True))
            elif len(down_children) > 1:
                for sibling in reversed(down_children):
                    stack.append((sibling, True))

    return will_be_deleted


def _resolve_align_side(value: str, rtl: bool) -> str:
    lowered = value.strip().lower()
    if lowered == "start":
        return "right" if rtl else "left"
    if lowered == "end":
        return "left" if rtl else "right"
    return lowered


def _is_rtl_direction(value: str | None) -> bool:
    return bool(value and _RTL_RE.match(value.strip()))


def _check_text_align_conflict(node: Tag, root: Tag) -> bool:
    ta = _get_inline_style_value(node, "text-align")
    if not ta or not _LOGICAL_ALIGN_RE.match(ta):
        return False
    node_rtl = _is_rtl_direction(_get_inline_style_value(node, "direction"))
    rtl = node_rtl
    ancestor: Any = None if node is root else node.parent
    ancestor_ta: str | None = None
    while isinstance(ancestor, Tag):
        if _is_rtl_direction(_get_inline_style_value(ancestor, "direction")):
            rtl = True
        value = _get_inline_style_value(ancestor, "text-align")
        if value:
            ancestor_ta = value
            break
        if ancestor is root:
            break
        ancestor = ancestor.parent
    node_side = _resolve_align_side(ta, node_rtl)
    ancestor_side = _resolve_align_side(ancestor_ta, rtl) if ancestor_ta else "left"
    return node_side != ancestor_side and not (node_side == "left" and ancestor_side == "justify")


def _compute_static_violations(html: str) -> tuple[ComplianceViolation, ...]:
    soup = BeautifulSoup(f"<div>{html or ''}</div>", "html.parser")
    root = soup.find("div")
    if not isinstance(root, Tag):
        return ()

    # Strip active/head elements just like the sandboxed browser runner.
    for node in list(root.find_all(_STRIPPED_TAGS)):
        node.decompose()
    for comment in list(root.find_all(string=lambda text: isinstance(text, Comment))):
        comment.extract()

    paragraphs = _get_para_list(root)
    nested_nodes = _detect_nested_nodes(root)

    block_idx_map: dict[int, int] = {}
    for idx, p_node in enumerate(paragraphs):
        anc: Any = None if p_node is root else p_node.parent
        while isinstance(anc, Tag):
            aid = id(anc)
            if aid in block_idx_map:
                break
            block_idx_map[aid] = idx
            if anc is root:
                break
            anc = anc.parent

    height_zero_items: list[ComplianceViolationItem] = []
    caret_color_items: list[ComplianceViolationItem] = []
    opacity_items: list[ComplianceViolationItem] = []
    animate_begin_items: list[ComplianceViolationItem] = []
    text_align_items: list[ComplianceViolationItem] = []

    for idx, p_node in enumerate(paragraphs):
        # Always stamp paragraph subtree for nestNodes reverse lookup.
        stamp_queue: deque[Tag] = deque([p_node])
        while stamp_queue:
            cur = stamp_queue.popleft()
            block_idx_map[id(cur)] = idx
            for child in _element_children(cur):
                stamp_queue.append(child)

        p_html = str(p_node)
        if p_html and not _QUICK_STATIC_RE.search(p_html):
            continue
        if _is_empty_paragraph(p_node):
            continue

        para_opacity: ComplianceViolationItem | None = None
        para_caret: ComplianceViolationItem | None = None
        para_text_align: ComplianceViolationItem | None = None
        para_animate: ComplianceViolationItem | None = None
        para_height_seen: set[int] = set()
        para_height_items: list[ComplianceViolationItem] = []

        init_inside_svg = False
        init_inside_svg_mode = False
        svg_anc: Any = None if p_node is root else p_node.parent
        while isinstance(svg_anc, Tag):
            if _tag_name(svg_anc) == "svg":
                init_inside_svg = True
            if _attr_str(svg_anc, "data-mode") == "svg":
                init_inside_svg_mode = True
            if (init_inside_svg and init_inside_svg_mode) or svg_anc is root:
                break
            svg_anc = svg_anc.parent

        bfs: deque[tuple[Tag, bool, bool]] = deque([(p_node, init_inside_svg, init_inside_svg_mode)])
        while bfs:
            n, inside_svg, inside_svg_mode = bfs.popleft()
            tag = _tag_name(n)
            block_idx_map[id(n)] = idx
            cur_inside_svg = inside_svg or tag == "svg"
            cur_inside_svg_mode = inside_svg_mode or _attr_str(n, "data-mode") == "svg"

            # 1. opacity: img with opacity:0
            if tag == "img":
                op = _get_inline_style_value(n, "opacity")
                style_raw = _attr_str(n, "style") or ""
                op_is_zero = False
                if op is not None:
                    op_clean = re.sub(r"\s*!important\s*$", "", op, flags=re.IGNORECASE).strip()
                    if _OPACITY_ZERO_VAL_RE.match(op_clean):
                        op_is_zero = True
                    else:
                        try:
                            op_is_zero = float(op_clean) == 0.0
                        except ValueError:
                            op_is_zero = False
                if op_is_zero or (op is None and _OPACITY_ZERO_STYLE_RE.search(style_raw)):
                    para_opacity = ComplianceViolationItem(
                        paragraph_index=idx,
                        outer_html=_clean_outer_html(n),
                    )

            # 2. caret-color: transparent rgba(0,0,0,0) on non-empty node
            caret = _get_inline_style_value(n, "caret-color")
            if caret and _is_transparent_rgba(caret) and not _is_empty_paragraph(n):
                para_caret = ComplianceViolationItem(
                    paragraph_index=idx,
                    outer_html=_clean_outer_html(n),
                )

            # 3. text-align: start/end conflicting with inherited ancestor alignment
            if _check_text_align_conflict(n, root):
                para_text_align = ComplianceViolationItem(
                    paragraph_index=idx,
                    outer_html=_clean_outer_html(n),
                )

            # 4. animate-begin: touchstart without click
            if tag in _ANIMATE_TAGS:
                begin_attr = _attr_str(n, "begin")
                if begin_attr and _TOUCHSTART_RE.search(begin_attr) and not _CLICK_RE.search(begin_attr):
                    para_animate = ComplianceViolationItem(
                        paragraph_index=idx,
                        outer_html=_clean_outer_html(n),
                    )

            # 5. height:0 with visible text outside SVG / data-mode="svg"
            if not cur_inside_svg and not cur_inside_svg_mode:
                h = _get_inline_style_value(n, "height")
                if h is not None and _HEIGHT_ZERO_RE.match(h.strip()):
                    text_content = _INVISIBLE_TEXT_RE.sub("", n.get_text())
                    if text_content and id(n) not in para_height_seen:
                        para_height_seen.add(id(n))
                        para_height_items.append(
                            ComplianceViolationItem(
                                paragraph_index=idx,
                                outer_html=_clean_outer_html(n),
                            )
                        )

            for child in _element_children(n):
                bfs.append((child, cur_inside_svg, cur_inside_svg_mode))

        if para_height_items:
            height_zero_items.extend(para_height_items)
        if para_caret is not None:
            caret_color_items.append(para_caret)
        if para_opacity is not None:
            opacity_items.append(para_opacity)
        if para_animate is not None:
            animate_begin_items.append(para_animate)
        if para_text_align is not None:
            text_align_items.append(para_text_align)

    violations: list[ComplianceViolation] = []
    if height_zero_items:
        violations.append(
            ComplianceViolation(key="height", message=PROPERTY_RULES["height"], items=height_zero_items)
        )
    if caret_color_items:
        violations.append(
            ComplianceViolation(key="caret-color", message=PROPERTY_RULES["caret-color"], items=caret_color_items)
        )
    if opacity_items:
        violations.append(
            ComplianceViolation(key="opacity", message=PROPERTY_RULES["opacity"], items=opacity_items)
        )
    if animate_begin_items:
        violations.append(
            ComplianceViolation(
                key="animate-begin", message=PROPERTY_RULES["animate-begin"], items=animate_begin_items
            )
        )
    if text_align_items:
        violations.append(
            ComplianceViolation(key="text-align", message=PROPERTY_RULES["text-align"], items=text_align_items)
        )

    # 6. nestNodes: dedupe by paragraphIndex, keeping outermost (longest outerHTML)
    if nested_nodes:
        by_para: dict[Any, ComplianceViolationItem] = {}
        for item in nested_nodes:
            para_idx = _resolve_paragraph_index(item, paragraphs, block_idx_map, root)
            outer_html = _clean_outer_html(item)
            key: Any = f"p_{para_idx}" if para_idx != -1 else id(item)
            existing = by_para.get(key)
            if existing is None or len(existing.outer_html) < len(outer_html):
                by_para[key] = ComplianceViolationItem(paragraph_index=para_idx, outer_html=outer_html)
        violations.append(
            ComplianceViolation(
                key="nestNodes",
                message=PROPERTY_RULES["nest-level"],
                items=list(by_para.values()),
            )
        )

    return tuple(violations)


_STATIC_CACHE_LOCK = threading.Lock()
_STATIC_CACHE: OrderedDict[str, tuple[ComplianceViolation, ...]] = OrderedDict()


def _cached_static_violations(html: str) -> tuple[ComplianceViolation, ...]:
    digest = compute_html_sha256(html)
    with _STATIC_CACHE_LOCK:
        cached = _STATIC_CACHE.get(digest)
        if cached is not None:
            _STATIC_CACHE.move_to_end(digest)
            return cached
    violations = _compute_static_violations(html)
    with _STATIC_CACHE_LOCK:
        _STATIC_CACHE[digest] = violations
        _STATIC_CACHE.move_to_end(digest)
        while len(_STATIC_CACHE) > _STATIC_CACHE_MAX_ENTRIES:
            _STATIC_CACHE.popitem(last=False)
    return violations


def run_static_compliance_check(html: str, *, reason: str = "") -> ComplianceReport:
    """Run the pure-Python static compliance subset without launching a browser."""
    try:
        violations = list(_cached_static_violations(html))
    except Exception as exc:  # noqa: BLE001 - static failure must never block editing.
        detail = str(exc).strip()
        suffix = f"{type(exc).__name__}{f'：{detail}' if detail else ''}"
        logger.warning("wechat_compliance_static_failed type=%s detail=%s", type(exc).__name__, detail, exc_info=True)
        return ComplianceReport.unavailable(f"服务端静态合规检测失败：{suffix}", mode="static")

    prefix = f"{reason.strip()}；" if reason.strip() else "当前无在线编辑器客户端，"
    skipped_label = " / ".join(STATIC_SKIPPED_RULES)
    if violations:
        detail = f"{prefix}已执行服务端静态层检测并发现 {len(violations)} 类静态违规；渲染类规则（{skipped_label}）需在浏览器中完成全量检测。"
    else:
        detail = f"{prefix}已执行服务端静态层检测（未发现静态违规）；渲染类规则（{skipped_label}）尚未验证，打开编辑器后可一键完成全量检测。"
    warn_msg = (
        f"本次仅执行服务端静态层检测，已跳过依赖真实浏览器渲染的规则（{skipped_label}）；"
        "请在编辑器在线状态下执行检测以完成完整官方规则验证。"
    )
    return ComplianceReport(
        engine=ComplianceEngineStatus(
            available=True,
            detail=detail,
            mode="static",
            skipped_rules=STATIC_SKIPPED_RULES,
        ),
        is_valid=False if violations else None,
        violations=violations,
        warn_msgs=[warn_msg],
    )


def format_compliance_report_for_model(
    report: Mapping[str, Any],
    *,
    redact_fn: Callable[[str], str] | None = None,
    max_outer_html_chars: int = 800,
    max_items_per_group: int = 20,
) -> dict[str, Any]:
    """Return a compact, inline-data-safe copy of a compliance report for LLM tool output."""
    compact: dict[str, Any] = {
        key: value
        for key, value in report.items()
        if key != "violations"
    }
    raw_violations = report.get("violations")
    if not isinstance(raw_violations, list):
        return compact

    compact_violations: list[dict[str, Any]] = []
    for group in raw_violations:
        if not isinstance(group, Mapping):
            continue
        raw_items = group.get("items")
        items = raw_items if isinstance(raw_items, list) else []
        trimmed_items: list[dict[str, Any]] = []
        for item in items[:max_items_per_group]:
            if not isinstance(item, Mapping):
                continue
            outer_html = str(item.get("outerHTML") or "")
            if redact_fn is not None and outer_html:
                outer_html = redact_fn(outer_html)
            truncated = len(outer_html) > max_outer_html_chars
            if truncated:
                outer_html = outer_html[:max_outer_html_chars] + "…"
            entry: dict[str, Any] = {
                "paragraphIndex": item.get("paragraphIndex"),
                "outerHTML": outer_html,
                "rules": str(item.get("rules") or ""),
            }
            if truncated:
                entry["outerHTMLTruncated"] = True
            measurements = item.get("measurements")
            if isinstance(measurements, Mapping) and measurements:
                entry["measurements"] = dict(measurements)
            trimmed_items.append(entry)
        group_entry: dict[str, Any] = {
            "key": str(group.get("key") or ""),
            "message": str(group.get("message") or ""),
            "totalItems": len(items),
            "items": trimmed_items,
        }
        if len(items) > max_items_per_group:
            group_entry["omittedItems"] = len(items) - max_items_per_group
        compact_violations.append(group_entry)
    compact["violations"] = compact_violations
    return compact


# ---------------------------------------------------------------------------
# In-memory SSE delegation broker (online client browser <-> Agent worker)
# ---------------------------------------------------------------------------

@dataclass
class PendingClientComplianceCheck:
    request_id: str
    run_id: str
    document_id: int
    user_id: int
    html: str
    html_sha256: str
    timeout_seconds: float
    created_at: float
    expires_at: float
    done: threading.Event = field(default_factory=threading.Event)
    report: ComplianceReport | None = None
    fallback_reason: str | None = None

    def sse_payload(self) -> dict[str, Any]:
        remaining_ms = max(1_000, round((self.expires_at - monotonic()) * 1000))
        return {
            "request_id": self.request_id,
            "run_id": self.run_id,
            "document_id": self.document_id,
            "html_sha256": self.html_sha256,
            "engine_version": OFFICIAL_ENGINE_VERSION,
            "engine_commit": OFFICIAL_ENGINE_COMMIT,
            "timeout_ms": remaining_ms,
        }


class ClientComplianceBroker:
    """Coordinates ephemeral SSE-delegated browser compliance checks."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._pending: dict[str, PendingClientComplianceCheck] = {}
        self._browser_cache: OrderedDict[str, tuple[float, ComplianceReport]] = OrderedDict()

    def get_cached_browser_report(self, html_sha256: str) -> ComplianceReport | None:
        now = monotonic()
        with self._lock:
            entry = self._browser_cache.get(html_sha256)
            if entry is None:
                return None
            expires_at, report = entry
            if expires_at <= now:
                self._browser_cache.pop(html_sha256, None)
                return None
            self._browser_cache.move_to_end(html_sha256)
            return report

    def _cache_browser_report(self, html_sha256: str, report: ComplianceReport) -> None:
        if not report.engine.available or report.engine.mode != "browser" or report.is_valid is None:
            return
        with self._lock:
            self._browser_cache[html_sha256] = (monotonic() + _BROWSER_CACHE_TTL_SECONDS, report)
            self._browser_cache.move_to_end(html_sha256)
            while len(self._browser_cache) > _BROWSER_CACHE_MAX_ENTRIES:
                self._browser_cache.popitem(last=False)

    def _purge_expired_locked(self, now: float) -> None:
        expired_ids = [
            req_id
            for req_id, item in self._pending.items()
            if item.expires_at <= now or item.done.is_set()
        ]
        for req_id in expired_ids:
            item = self._pending.pop(req_id, None)
            if item is not None and not item.done.is_set():
                item.fallback_reason = item.fallback_reason or "客户端浏览器检测超时"
                item.done.set()

    def create_request(
        self,
        *,
        run_id: str,
        document_id: int,
        user_id: int,
        html: str,
        timeout_seconds: float,
    ) -> PendingClientComplianceCheck:
        now = monotonic()
        effective_timeout = max(0.5, float(timeout_seconds))
        request = PendingClientComplianceCheck(
            request_id=uuid4().hex,
            run_id=str(run_id),
            document_id=int(document_id),
            user_id=int(user_id),
            html=html,
            html_sha256=compute_html_sha256(html),
            timeout_seconds=effective_timeout,
            created_at=now,
            expires_at=now + effective_timeout,
        )
        with self._lock:
            self._purge_expired_locked(now)
            # Evict oldest pending entry if capacity is exceeded.
            while len(self._pending) >= _MAX_PENDING_CLIENT_CHECKS:
                oldest_id = min(self._pending, key=lambda key: self._pending[key].created_at)
                oldest = self._pending.pop(oldest_id)
                oldest.fallback_reason = "待处理客户端检测请求过多"
                oldest.done.set()
            self._pending[request.request_id] = request
        return request

    def get_request(
        self,
        request_id: str,
        *,
        run_id: str,
        document_id: int,
        user_id: int,
    ) -> PendingClientComplianceCheck | None:
        now = monotonic()
        with self._lock:
            self._purge_expired_locked(now)
            item = self._pending.get(request_id)
            if (
                item is None
                or item.run_id != run_id
                or item.document_id != document_id
                or item.user_id != user_id
                or item.done.is_set()
            ):
                return None
            return item

    def active_request_payloads_for_run(self, run_id: str, *, user_id: int | None = None) -> list[dict[str, Any]]:
        now = monotonic()
        with self._lock:
            self._purge_expired_locked(now)
            return [
                item.sse_payload()
                for item in self._pending.values()
                if item.run_id == run_id
                and not item.done.is_set()
                and (user_id is None or item.user_id == user_id)
            ]

    def submit_result(
        self,
        request_id: str,
        *,
        run_id: str,
        document_id: int,
        user_id: int,
        html_sha256: str,
        available: bool = True,
        raw_result: Mapping[str, Any] | None = None,
        detail: str = "",
        engine_version: str = "",
        engine_commit: str = "",
    ) -> tuple[bool, str]:
        now = monotonic()
        with self._lock:
            self._purge_expired_locked(now)
            item = self._pending.get(request_id)
            if item is None or item.done.is_set():
                return False, "expired_or_resolved"
            if item.run_id != run_id or item.document_id != document_id or item.user_id != user_id:
                return False, "forbidden_or_mismatch"
            if html_sha256.strip().lower() != item.html_sha256.lower():
                return False, "html_mismatch"
            if (
                engine_version
                and engine_version.strip() != OFFICIAL_ENGINE_VERSION
            ) or (
                engine_commit
                and engine_commit.strip() != OFFICIAL_ENGINE_COMMIT
            ):
                item.fallback_reason = "浏览器端规则包版本与服务端不一致（请刷新页面）"
                item.done.set()
                self._pending.pop(request_id, None)
                return False, "engine_version_mismatch"

            if not available or raw_result is None:
                reason = _truncate_text(detail.strip(), 200) if detail.strip() else "浏览器端沙箱检测不可用"
                item.fallback_reason = reason
                item.done.set()
                self._pending.pop(request_id, None)
                return True, "fallback_static"

            try:
                report = parse_client_compliance_result(raw_result)
            except ValueError as exc:
                item.fallback_reason = str(exc)
                item.done.set()
                self._pending.pop(request_id, None)
                return False, "invalid_report"

            item.report = report
            item.done.set()
            self._pending.pop(request_id, None)

        self._cache_browser_report(item.html_sha256, report)
        return True, "accepted"

    def remove_request(self, request_id: str) -> None:
        with self._lock:
            item = self._pending.pop(request_id, None)
            if item is not None and not item.done.is_set():
                item.done.set()

    def cancel_run(self, run_id: str, reason: str = "本轮运行已结束") -> None:
        with self._lock:
            matching = [req_id for req_id, item in self._pending.items() if item.run_id == run_id]
            for req_id in matching:
                item = self._pending.pop(req_id, None)
                if item is not None and not item.done.is_set():
                    item.fallback_reason = reason
                    item.done.set()

    def clear(self) -> None:
        with self._lock:
            items = list(self._pending.values())
            self._pending.clear()
            self._browser_cache.clear()
        for item in items:
            if not item.done.is_set():
                item.fallback_reason = "合规检测服务已关闭"
                item.done.set()


client_compliance_broker = ClientComplianceBroker()


def run_compliance_check(
    html: str,
    timeout_seconds: float | None = None,  # Retained for call-site compatibility.
    *,
    reason: str = "",
) -> ComplianceReport:
    """Run server-side static compliance verification without launching a browser."""
    del timeout_seconds
    return run_static_compliance_check(html, reason=reason)


def run_delegated_compliance_check(
    html: str,
    *,
    run_id: str,
    document_id: int,
    user_id: int,
    get_subscriber_presence: Callable[[], tuple[int, float | None]],
    publish_request: Callable[[dict[str, Any]], bool],
    timeout_seconds: float,
    reconnect_grace_seconds: float = 1.5,
    cancel_requested: Callable[[], bool] | None = None,
    broker: ClientComplianceBroker | None = None,
    poll_interval_seconds: float = 0.2,
    static_checker: Callable[[str, str], ComplianceReport] | None = None,
) -> ComplianceReport:
    """Delegate full verification to an online browser via SSE, else fall back to static rules.

    Never launches a browser on the server. When the initiating user has no
    active SSE subscription (and did not disconnect within ``reconnect_grace_seconds``),
    this returns the static subset immediately without waiting.
    """
    active_broker = broker or client_compliance_broker
    run_static = static_checker or (lambda source, reason: run_static_compliance_check(source, reason=reason))

    digest = compute_html_sha256(html)
    cached = active_broker.get_cached_browser_report(digest)
    if cached is not None:
        return cached

    if cancel_requested is not None and cancel_requested():
        return ComplianceReport.unavailable("本轮运行正在停止，已跳过合规检测。", mode="static")

    grace = max(0.0, float(reconnect_grace_seconds))
    timeout = max(0.5, float(timeout_seconds))
    poll = max(0.01, min(0.25, float(poll_interval_seconds)))

    active_count, seconds_since_disconnect = get_subscriber_presence()
    in_reconnect_window = (
        active_count == 0
        and grace > 0
        and seconds_since_disconnect is not None
        and seconds_since_disconnect <= grace
    )
    if active_count <= 0 and not in_reconnect_window:
        return run_static(html, "当前用户未在线")

    pending = active_broker.create_request(
        run_id=run_id,
        document_id=document_id,
        user_id=user_id,
        html=html,
        timeout_seconds=timeout,
    )
    try:
        try:
            publish_request(pending.sse_payload())
        except Exception:  # noqa: BLE001 - fall back to static check on transport issues.
            logger.warning("wechat_compliance_sse_dispatch_failed run=%s request=%s", run_id, pending.request_id, exc_info=True)
            return run_static(html, "未能通过 SSE 向在线浏览器下发检测请求")

        offline_since: float | None = None if active_count > 0 else monotonic()
        while True:
            remaining = pending.expires_at - monotonic()
            if remaining <= 0:
                break
            if pending.done.wait(timeout=min(poll, remaining)):
                break
            if cancel_requested is not None and cancel_requested():
                return ComplianceReport.unavailable("本轮运行正在停止，已取消合规检测。", mode="static")
            current_active, _ = get_subscriber_presence()
            if current_active > 0:
                offline_since = None
            else:
                now = monotonic()
                if offline_since is None:
                    offline_since = now
                elif now - offline_since >= grace:
                    return run_static(html, "在线浏览器连接已断开")

        if pending.report is not None:
            return pending.report
        fallback_reason = pending.fallback_reason or f"在线浏览器在 {timeout:g} 秒内未返回检测结果"
        return run_static(html, fallback_reason)
    finally:
        active_broker.remove_request(pending.request_id)


def close_official_compliance_engine() -> None:
    """Release in-memory compliance caches and wake any waiting SSE delegation calls."""
    client_compliance_broker.clear()
    with _STATIC_CACHE_LOCK:
        _STATIC_CACHE.clear()


atexit.register(close_official_compliance_engine)
