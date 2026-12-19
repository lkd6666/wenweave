"""Online concurrency limits, user/group overrides, priority policy, and live runtime monitor."""
from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Iterable

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.db.datetime import database_clock_to_utc
from app.models.agent_run import AgentRun, AgentRunStatus
from app.models.ai_image_model import AIImageModel
from app.models.ai_model import AIModel
from app.models.ai_provider import AIProvider
from app.models.app_runtime_lock import AppRuntimeLock
from app.models.concurrency_settings import (
    DEFAULT_HIGH_PRIORITY_THRESHOLD,
    DEFAULT_USER_PRIORITY,
    MAX_PRIORITY,
    MIN_PRIORITY,
    ConcurrencySettings,
    GroupConcurrencyRule,
    UserConcurrencyRule,
)
from app.models.document import Document
from app.models.gzh_theme import GzhThemeGeneration, GzhThemeGenerationStatus
from app.models.image_generation import ImageGeneration, ImageGenerationStatus
from app.models.model_call_record import ModelCallRecord, ModelCallStatus
from app.models.template_library import TemplateGeneration, TemplateGenerationStatus
from app.models.user import User
from app.models.user_group import UserGroup, user_group_members
from app.schemas.concurrency import (
    ConcurrencyConfigRead,
    ConcurrencyEnvDefaults,
    ConcurrencyGlobalSettingsRead,
    ConcurrencyGlobalSettingsUpdate,
    GroupConcurrencyRuleRead,
    GroupConcurrencyRuleUpsert,
    PolicySource,
    RuntimeActiveModelCallItem,
    RuntimeAgentRunItem,
    RuntimeBackgroundGenerationItem,
    RuntimeGroupUsageItem,
    RuntimeImageGenerationItem,
    RuntimeOverviewRead,
    RuntimeSummaryRead,
    RuntimeUserUsageItem,
    UserConcurrencyRuleRead,
    UserConcurrencyRuleUpsert,
)

logger = logging.getLogger(__name__)

EXECUTING_AGENT_RUN_STATUSES = (
    AgentRunStatus.PENDING,
    AgentRunStatus.RUNNING,
    AgentRunStatus.CANCELLING,
)
ACTIVE_AGENT_RUN_STATUSES = (
    AgentRunStatus.PENDING,
    AgentRunStatus.RUNNING,
    AgentRunStatus.WAITING_FOR_INPUT,
    AgentRunStatus.CANCELLING,
)
ACTIVE_IMAGE_STATUSES = (
    ImageGenerationStatus.PENDING,
    ImageGenerationStatus.RUNNING,
)
ACTIVE_THEME_STATUSES = (
    GzhThemeGenerationStatus.PENDING,
    GzhThemeGenerationStatus.RUNNING,
)
ACTIVE_TEMPLATE_STATUSES = (
    TemplateGenerationStatus.PENDING,
    TemplateGenerationStatus.RUNNING,
)


@dataclass(frozen=True)
class GlobalConcurrencySnapshot:
    global_max_concurrent_runs: int
    default_user_max_concurrent_runs: int
    default_user_starts_per_minute: int
    global_max_concurrent_image_generations: int
    default_user_max_concurrent_image_generations: int
    high_priority_reserved_slots: int
    high_priority_threshold: int
    default_user_priority: int
    updated_at: datetime | None


@dataclass(frozen=True)
class GroupCapConstraint:
    group_id: int
    group_name: str
    group_max_concurrent_runs: int | None
    group_max_concurrent_image_generations: int | None


@dataclass(frozen=True)
class EffectiveUserConcurrencyPolicy:
    user_id: int
    max_concurrent_runs: int
    max_concurrent_runs_source: PolicySource
    starts_per_minute: int
    starts_per_minute_source: PolicySource
    max_concurrent_image_generations: int
    max_concurrent_image_generations_source: PolicySource
    priority: int
    priority_source: PolicySource
    is_high_priority: bool
    group_caps: tuple[GroupCapConstraint, ...]


def _clamp_int(value: int | None, minimum: int, maximum: int, fallback: int) -> int:
    if value is None:
        return fallback
    return max(minimum, min(maximum, int(value)))


def _env_defaults() -> ConcurrencyEnvDefaults:
    env = get_settings()
    return ConcurrencyEnvDefaults(
        global_max_concurrent_runs=max(1, int(env.CHAT_AGENT_MAX_CONCURRENT_RUNS)),
        default_user_max_concurrent_runs=max(1, int(env.CHAT_AGENT_MAX_CONCURRENT_RUNS_PER_USER)),
        default_user_starts_per_minute=max(1, int(env.CHAT_AGENT_STARTS_PER_MINUTE)),
    )


def get_global_concurrency_snapshot(db: Session) -> GlobalConcurrencySnapshot:
    defaults = _env_defaults()
    row = db.get(ConcurrencySettings, 1)
    if row is None:
        return GlobalConcurrencySnapshot(
            global_max_concurrent_runs=defaults.global_max_concurrent_runs,
            default_user_max_concurrent_runs=defaults.default_user_max_concurrent_runs,
            default_user_starts_per_minute=defaults.default_user_starts_per_minute,
            global_max_concurrent_image_generations=defaults.global_max_concurrent_runs,
            default_user_max_concurrent_image_generations=defaults.default_user_max_concurrent_runs,
            high_priority_reserved_slots=0,
            high_priority_threshold=DEFAULT_HIGH_PRIORITY_THRESHOLD,
            default_user_priority=DEFAULT_USER_PRIORITY,
            updated_at=None,
        )
    global_runs = max(1, int(row.global_max_concurrent_runs))
    reserved = _clamp_int(row.high_priority_reserved_slots, 0, max(0, global_runs - 1), 0)
    return GlobalConcurrencySnapshot(
        global_max_concurrent_runs=global_runs,
        default_user_max_concurrent_runs=max(1, int(row.default_user_max_concurrent_runs)),
        default_user_starts_per_minute=max(1, int(row.default_user_starts_per_minute)),
        global_max_concurrent_image_generations=max(1, int(row.global_max_concurrent_image_generations)),
        default_user_max_concurrent_image_generations=max(1, int(row.default_user_max_concurrent_image_generations)),
        high_priority_reserved_slots=reserved,
        high_priority_threshold=_clamp_int(
            row.high_priority_threshold, MIN_PRIORITY, MAX_PRIORITY, DEFAULT_HIGH_PRIORITY_THRESHOLD
        ),
        default_user_priority=_clamp_int(
            row.default_user_priority, MIN_PRIORITY, MAX_PRIORITY, DEFAULT_USER_PRIORITY
        ),
        updated_at=row.updated_at,
    )


def _pick_effective(
    user_value: int | None,
    group_values: Iterable[int | None],
    global_value: int,
) -> tuple[int, PolicySource]:
    if user_value is not None:
        return int(user_value), "user"
    valid_group_values = [int(item) for item in group_values if item is not None]
    if valid_group_values:
        # When a user belongs to multiple groups, grant the highest member quota / priority.
        return max(valid_group_values), "group"
    return int(global_value), "global"


def _build_effective_policy(
    user_id: int,
    snapshot: GlobalConcurrencySnapshot,
    user_rule: UserConcurrencyRule | None,
    groups: list[tuple[int, str, GroupConcurrencyRule | None]],
) -> EffectiveUserConcurrencyPolicy:
    max_runs, max_runs_src = _pick_effective(
        user_rule.max_concurrent_runs if user_rule else None,
        (rule.member_max_concurrent_runs if rule else None for _, _, rule in groups),
        snapshot.default_user_max_concurrent_runs,
    )
    starts_pm, starts_pm_src = _pick_effective(
        user_rule.starts_per_minute if user_rule else None,
        (rule.member_starts_per_minute if rule else None for _, _, rule in groups),
        snapshot.default_user_starts_per_minute,
    )
    max_images, max_images_src = _pick_effective(
        user_rule.max_concurrent_image_generations if user_rule else None,
        (rule.member_max_concurrent_image_generations if rule else None for _, _, rule in groups),
        snapshot.default_user_max_concurrent_image_generations,
    )
    priority, priority_src = _pick_effective(
        user_rule.priority if user_rule else None,
        (rule.priority if rule else None for _, _, rule in groups),
        snapshot.default_user_priority,
    )
    priority = _clamp_int(priority, MIN_PRIORITY, MAX_PRIORITY, snapshot.default_user_priority)
    caps = tuple(
        GroupCapConstraint(
            group_id=group_id,
            group_name=group_name,
            group_max_concurrent_runs=rule.group_max_concurrent_runs if rule else None,
            group_max_concurrent_image_generations=rule.group_max_concurrent_image_generations if rule else None,
        )
        for group_id, group_name, rule in groups
        if rule is not None
        and (
            rule.group_max_concurrent_runs is not None
            or rule.group_max_concurrent_image_generations is not None
        )
    )
    return EffectiveUserConcurrencyPolicy(
        user_id=user_id,
        max_concurrent_runs=max(1, max_runs),
        max_concurrent_runs_source=max_runs_src,
        starts_per_minute=max(1, starts_pm),
        starts_per_minute_source=starts_pm_src,
        max_concurrent_image_generations=max(1, max_images),
        max_concurrent_image_generations_source=max_images_src,
        priority=priority,
        priority_source=priority_src,
        is_high_priority=priority >= snapshot.high_priority_threshold,
        group_caps=caps,
    )


def resolve_effective_user_policy(
    db: Session,
    user_id: int,
    *,
    snapshot: GlobalConcurrencySnapshot | None = None,
) -> EffectiveUserConcurrencyPolicy:
    effective_snapshot = snapshot or get_global_concurrency_snapshot(db)
    user_rule = db.get(UserConcurrencyRule, user_id)
    group_rows = (
        db.query(UserGroup.id, UserGroup.name, GroupConcurrencyRule)
        .join(user_group_members, user_group_members.c.group_id == UserGroup.id)
        .outerjoin(GroupConcurrencyRule, GroupConcurrencyRule.group_id == UserGroup.id)
        .filter(user_group_members.c.user_id == user_id)
        .all()
    )
    groups = [(int(row[0]), str(row[1]), row[2]) for row in group_rows]
    return _build_effective_policy(user_id, effective_snapshot, user_rule, groups)


def _acquire_admission_gate(db: Session, *, unavailable_detail: str) -> None:
    gate = db.query(AppRuntimeLock).filter(AppRuntimeLock.name == "agent-admission").with_for_update().first()
    if gate is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=unavailable_detail)
    if db.get_bind().dialect.name == "sqlite":
        db.query(AppRuntimeLock).filter_by(name=gate.name).update({"name": gate.name})


def _database_one_minute_ago(db: Session) -> datetime:
    database_now = db.query(func.now()).scalar()
    if isinstance(database_now, datetime):
        return database_now - timedelta(minutes=1)
    logger.warning("agent_start_rate_limit_database_clock_unavailable")
    return datetime.now(timezone.utc) - timedelta(minutes=1)


def require_agent_capacity(
    db: Session,
    user_id: int,
    *,
    resume: bool = False,
) -> EffectiveUserConcurrencyPolicy:
    """Shared serialized admission gate for AI chat runs (global, priority reserve, group, user, rate)."""
    _acquire_admission_gate(db, unavailable_detail="Agent 准入服务正在初始化")
    snapshot = get_global_concurrency_snapshot(db)
    policy = resolve_effective_user_policy(db, user_id, snapshot=snapshot)

    active_query = db.query(AgentRun).filter(AgentRun.status.in_(EXECUTING_AGENT_RUN_STATUSES))
    total_active = active_query.count()
    global_limit = snapshot.global_max_concurrent_runs
    if total_active >= global_limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Agent 当前繁忙（全局并发已达上限 {global_limit}），请稍后重试",
            headers={"Retry-After": "5"},
        )
    normal_limit = max(1, global_limit - snapshot.high_priority_reserved_slots)
    if not policy.is_high_priority and snapshot.high_priority_reserved_slots > 0 and total_active >= normal_limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Agent 当前繁忙（剩余 {snapshot.high_priority_reserved_slots} 个槽位已预留给高优先级用户），请稍后重试"
            ),
            headers={"Retry-After": "5"},
        )

    for cap in policy.group_caps:
        if cap.group_max_concurrent_runs is None:
            continue
        group_active = (
            active_query.join(user_group_members, user_group_members.c.user_id == AgentRun.user_id)
            .filter(user_group_members.c.group_id == cap.group_id)
            .count()
        )
        if group_active >= cap.group_max_concurrent_runs:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"所属用户组「{cap.group_name}」并发已达上限（{cap.group_max_concurrent_runs}），请稍后重试",
                headers={"Retry-After": "5"},
            )

    user_active = active_query.filter(AgentRun.user_id == user_id).count()
    if user_active >= policy.max_concurrent_runs:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"你已有过多 Agent 正在执行（上限 {policy.max_concurrent_runs}），请等待完成后再试",
            headers={"Retry-After": "5"},
        )

    if resume:
        return policy

    one_minute_ago = _database_one_minute_ago(db)
    recent_starts = (
        db.query(AgentRun)
        .filter(AgentRun.user_id == user_id, AgentRun.created_at >= one_minute_ago)
        .count()
    )
    if recent_starts >= policy.starts_per_minute:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Agent 启动过于频繁（每分钟上限 {policy.starts_per_minute} 次），请稍后再试",
            headers={"Retry-After": "60"},
        )
    return policy


def require_image_generation_capacity(db: Session, user_id: int) -> EffectiveUserConcurrencyPolicy:
    """Shared serialized admission gate for AI image generation / edit jobs."""
    _acquire_admission_gate(db, unavailable_detail="图片任务准入服务正在初始化")
    snapshot = get_global_concurrency_snapshot(db)
    policy = resolve_effective_user_policy(db, user_id, snapshot=snapshot)

    pending = db.query(ImageGeneration).filter(ImageGeneration.status.in_(ACTIVE_IMAGE_STATUSES))
    if pending.count() >= snapshot.global_max_concurrent_image_generations:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"图片任务已达全局并发上限（{snapshot.global_max_concurrent_image_generations}），请稍后重试",
            headers={"Retry-After": "5"},
        )
    for cap in policy.group_caps:
        if cap.group_max_concurrent_image_generations is None:
            continue
        group_pending = (
            pending.join(user_group_members, user_group_members.c.user_id == ImageGeneration.user_id)
            .filter(user_group_members.c.group_id == cap.group_id)
            .count()
        )
        if group_pending >= cap.group_max_concurrent_image_generations:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    f"所属用户组「{cap.group_name}」图片任务并发已达上限"
                    f"（{cap.group_max_concurrent_image_generations}），请稍后重试"
                ),
                headers={"Retry-After": "5"},
            )
    if pending.filter(ImageGeneration.user_id == user_id).count() >= policy.max_concurrent_image_generations:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"你的图片任务已达并发上限（{policy.max_concurrent_image_generations}），请稍后重试",
            headers={"Retry-After": "5"},
        )
    return policy


def _settings_read(snapshot: GlobalConcurrencySnapshot, db: Session) -> ConcurrencyGlobalSettingsRead:
    return ConcurrencyGlobalSettingsRead(
        global_max_concurrent_runs=snapshot.global_max_concurrent_runs,
        default_user_max_concurrent_runs=snapshot.default_user_max_concurrent_runs,
        default_user_starts_per_minute=snapshot.default_user_starts_per_minute,
        global_max_concurrent_image_generations=snapshot.global_max_concurrent_image_generations,
        default_user_max_concurrent_image_generations=snapshot.default_user_max_concurrent_image_generations,
        high_priority_reserved_slots=snapshot.high_priority_reserved_slots,
        high_priority_threshold=snapshot.high_priority_threshold,
        default_user_priority=snapshot.default_user_priority,
        updated_at=database_clock_to_utc(snapshot.updated_at, db) if snapshot.updated_at is not None else None,
        env_defaults=_env_defaults(),
    )


def get_concurrency_config(db: Session) -> ConcurrencyConfigRead:
    snapshot = get_global_concurrency_snapshot(db)
    groups = db.query(UserGroup).order_by(UserGroup.name.asc(), UserGroup.id.asc()).all()
    group_rule_map = {rule.group_id: rule for rule in db.query(GroupConcurrencyRule).all()}
    member_links = db.query(user_group_members.c.group_id, user_group_members.c.user_id).all()
    group_member_counts: dict[int, int] = {}
    user_group_ids_map: dict[int, list[int]] = {}
    for gid, uid in member_links:
        group_id = int(gid)
        user_id = int(uid)
        group_member_counts[group_id] = group_member_counts.get(group_id, 0) + 1
        user_group_ids_map.setdefault(user_id, []).append(group_id)
    group_name_map = {int(group.id): group.name for group in groups}

    group_reads: list[GroupConcurrencyRuleRead] = []
    for group in groups:
        rule = group_rule_map.get(group.id)
        group_reads.append(
            GroupConcurrencyRuleRead(
                group_id=int(group.id),
                group_name=group.name,
                member_count=group_member_counts.get(int(group.id), 0),
                has_rule=rule is not None,
                group_max_concurrent_runs=rule.group_max_concurrent_runs if rule else None,
                member_max_concurrent_runs=rule.member_max_concurrent_runs if rule else None,
                member_starts_per_minute=rule.member_starts_per_minute if rule else None,
                group_max_concurrent_image_generations=rule.group_max_concurrent_image_generations if rule else None,
                member_max_concurrent_image_generations=rule.member_max_concurrent_image_generations if rule else None,
                priority=rule.priority if rule else None,
                note=rule.note if rule else "",
                updated_at=database_clock_to_utc(rule.updated_at, db) if rule else None,
            )
        )

    users = db.query(User).order_by(User.id.asc()).all()
    user_rule_map = {rule.user_id: rule for rule in db.query(UserConcurrencyRule).all()}
    user_reads: list[UserConcurrencyRuleRead] = []
    for user in users:
        uid = int(user.id)
        gids = sorted(user_group_ids_map.get(uid, []))
        group_tuples = [(gid, group_name_map.get(gid, ""), group_rule_map.get(gid)) for gid in gids]
        rule = user_rule_map.get(uid)
        policy = _build_effective_policy(uid, snapshot, rule, group_tuples)
        user_reads.append(
            UserConcurrencyRuleRead(
                user_id=uid,
                username=user.username,
                display_name=user.display_name,
                role=user.role.value,
                is_active=bool(user.is_active),
                group_ids=gids,
                group_names=[group_name_map[gid] for gid in gids if gid in group_name_map],
                has_rule=rule is not None,
                max_concurrent_runs=rule.max_concurrent_runs if rule else None,
                starts_per_minute=rule.starts_per_minute if rule else None,
                max_concurrent_image_generations=rule.max_concurrent_image_generations if rule else None,
                priority=rule.priority if rule else None,
                note=rule.note if rule else "",
                updated_at=database_clock_to_utc(rule.updated_at, db) if rule else None,
                effective_max_concurrent_runs=policy.max_concurrent_runs,
                effective_max_concurrent_runs_source=policy.max_concurrent_runs_source,
                effective_starts_per_minute=policy.starts_per_minute,
                effective_starts_per_minute_source=policy.starts_per_minute_source,
                effective_max_concurrent_image_generations=policy.max_concurrent_image_generations,
                effective_max_concurrent_image_generations_source=policy.max_concurrent_image_generations_source,
                effective_priority=policy.priority,
                effective_priority_source=policy.priority_source,
                is_high_priority=policy.is_high_priority,
            )
        )

    return ConcurrencyConfigRead(
        settings=_settings_read(snapshot, db),
        group_rules=group_reads,
        user_rules=user_reads,
    )


def update_global_concurrency_settings(
    db: Session,
    payload: ConcurrencyGlobalSettingsUpdate,
    *,
    actor_user_id: int,
) -> ConcurrencyGlobalSettingsRead:
    row = db.get(ConcurrencySettings, 1)
    if row is None:
        row = ConcurrencySettings(id=1)
        db.add(row)
    row.global_max_concurrent_runs = payload.global_max_concurrent_runs
    row.default_user_max_concurrent_runs = payload.default_user_max_concurrent_runs
    row.default_user_starts_per_minute = payload.default_user_starts_per_minute
    row.global_max_concurrent_image_generations = payload.global_max_concurrent_image_generations
    row.default_user_max_concurrent_image_generations = payload.default_user_max_concurrent_image_generations
    row.high_priority_reserved_slots = payload.high_priority_reserved_slots
    row.high_priority_threshold = payload.high_priority_threshold
    row.default_user_priority = payload.default_user_priority
    row.updated_by_id = actor_user_id
    db.commit()
    db.refresh(row)
    return _settings_read(get_global_concurrency_snapshot(db), db)


def _is_empty_group_rule(payload: GroupConcurrencyRuleUpsert) -> bool:
    return (
        payload.group_max_concurrent_runs is None
        and payload.member_max_concurrent_runs is None
        and payload.member_starts_per_minute is None
        and payload.group_max_concurrent_image_generations is None
        and payload.member_max_concurrent_image_generations is None
        and payload.priority is None
        and not payload.note.strip()
    )


def upsert_group_concurrency_rule(
    db: Session, group_id: int, payload: GroupConcurrencyRuleUpsert
) -> GroupConcurrencyRuleRead:
    group = db.get(UserGroup, group_id)
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="用户组不存在")
    rule = db.get(GroupConcurrencyRule, group_id)
    if _is_empty_group_rule(payload):
        if rule is not None:
            db.delete(rule)
            db.commit()
        rule = None
    else:
        if rule is None:
            rule = GroupConcurrencyRule(group_id=group_id)
            db.add(rule)
        rule.group_max_concurrent_runs = payload.group_max_concurrent_runs
        rule.member_max_concurrent_runs = payload.member_max_concurrent_runs
        rule.member_starts_per_minute = payload.member_starts_per_minute
        rule.group_max_concurrent_image_generations = payload.group_max_concurrent_image_generations
        rule.member_max_concurrent_image_generations = payload.member_max_concurrent_image_generations
        rule.priority = payload.priority
        rule.note = payload.note.strip()[:256]
        db.commit()
        db.refresh(rule)
    member_count = int(
        db.query(func.count(user_group_members.c.user_id))
        .filter(user_group_members.c.group_id == group_id)
        .scalar()
        or 0
    )
    return GroupConcurrencyRuleRead(
        group_id=int(group.id),
        group_name=group.name,
        member_count=member_count,
        has_rule=rule is not None,
        group_max_concurrent_runs=rule.group_max_concurrent_runs if rule else None,
        member_max_concurrent_runs=rule.member_max_concurrent_runs if rule else None,
        member_starts_per_minute=rule.member_starts_per_minute if rule else None,
        group_max_concurrent_image_generations=rule.group_max_concurrent_image_generations if rule else None,
        member_max_concurrent_image_generations=rule.member_max_concurrent_image_generations if rule else None,
        priority=rule.priority if rule else None,
        note=rule.note if rule else "",
        updated_at=database_clock_to_utc(rule.updated_at, db) if rule else None,
    )


def delete_group_concurrency_rule(db: Session, group_id: int) -> None:
    rule = db.get(GroupConcurrencyRule, group_id)
    if rule is not None:
        db.delete(rule)
        db.commit()


def _is_empty_user_rule(payload: UserConcurrencyRuleUpsert) -> bool:
    return (
        payload.max_concurrent_runs is None
        and payload.starts_per_minute is None
        and payload.max_concurrent_image_generations is None
        and payload.priority is None
        and not payload.note.strip()
    )


def upsert_user_concurrency_rule(
    db: Session, user_id: int, payload: UserConcurrencyRuleUpsert
) -> UserConcurrencyRuleRead:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="用户不存在")
    rule = db.get(UserConcurrencyRule, user_id)
    if _is_empty_user_rule(payload):
        if rule is not None:
            db.delete(rule)
            db.commit()
        rule = None
    else:
        if rule is None:
            rule = UserConcurrencyRule(user_id=user_id)
            db.add(rule)
        rule.max_concurrent_runs = payload.max_concurrent_runs
        rule.starts_per_minute = payload.starts_per_minute
        rule.max_concurrent_image_generations = payload.max_concurrent_image_generations
        rule.priority = payload.priority
        rule.note = payload.note.strip()[:256]
        db.commit()
        db.refresh(rule)

    snapshot = get_global_concurrency_snapshot(db)
    group_rows = (
        db.query(UserGroup.id, UserGroup.name, GroupConcurrencyRule)
        .join(user_group_members, user_group_members.c.group_id == UserGroup.id)
        .outerjoin(GroupConcurrencyRule, GroupConcurrencyRule.group_id == UserGroup.id)
        .filter(user_group_members.c.user_id == user_id)
        .order_by(UserGroup.id.asc())
        .all()
    )
    groups = [(int(row[0]), str(row[1]), row[2]) for row in group_rows]
    policy = _build_effective_policy(int(user.id), snapshot, rule, groups)
    return UserConcurrencyRuleRead(
        user_id=int(user.id),
        username=user.username,
        display_name=user.display_name,
        role=user.role.value,
        is_active=bool(user.is_active),
        group_ids=[gid for gid, _, _ in groups],
        group_names=[gname for _, gname, _ in groups],
        has_rule=rule is not None,
        max_concurrent_runs=rule.max_concurrent_runs if rule else None,
        starts_per_minute=rule.starts_per_minute if rule else None,
        max_concurrent_image_generations=rule.max_concurrent_image_generations if rule else None,
        priority=rule.priority if rule else None,
        note=rule.note if rule else "",
        updated_at=database_clock_to_utc(rule.updated_at, db) if rule else None,
        effective_max_concurrent_runs=policy.max_concurrent_runs,
        effective_max_concurrent_runs_source=policy.max_concurrent_runs_source,
        effective_starts_per_minute=policy.starts_per_minute,
        effective_starts_per_minute_source=policy.starts_per_minute_source,
        effective_max_concurrent_image_generations=policy.max_concurrent_image_generations,
        effective_max_concurrent_image_generations_source=policy.max_concurrent_image_generations_source,
        effective_priority=policy.priority,
        effective_priority_source=policy.priority_source,
        is_high_priority=policy.is_high_priority,
    )


def delete_user_concurrency_rule(db: Session, user_id: int) -> None:
    rule = db.get(UserConcurrencyRule, user_id)
    if rule is not None:
        db.delete(rule)
        db.commit()


def _as_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _elapsed_seconds(started_at: datetime | None, now_utc: datetime) -> int:
    normalized = _as_utc(started_at)
    if normalized is None:
        return 0
    return max(0, int((now_utc - normalized).total_seconds()))


def get_runtime_overview(db: Session) -> RuntimeOverviewRead:
    now_utc = datetime.now(timezone.utc)
    snapshot = get_global_concurrency_snapshot(db)
    one_minute_ago = _database_one_minute_ago(db)

    active_runs = (
        db.query(AgentRun)
        .filter(AgentRun.status.in_(ACTIVE_AGENT_RUN_STATUSES))
        .order_by(AgentRun.priority.desc(), AgentRun.created_at.asc())
        .all()
    )
    active_images = (
        db.query(ImageGeneration)
        .options(joinedload(ImageGeneration.model).joinedload(AIImageModel.provider))
        .filter(ImageGeneration.status.in_(ACTIVE_IMAGE_STATUSES))
        .order_by(ImageGeneration.created_at.asc())
        .all()
    )
    active_themes = (
        db.query(GzhThemeGeneration)
        .filter(GzhThemeGeneration.status.in_(ACTIVE_THEME_STATUSES))
        .order_by(GzhThemeGeneration.created_at.asc())
        .all()
    )
    active_templates = (
        db.query(TemplateGeneration)
        .filter(TemplateGeneration.status.in_(ACTIVE_TEMPLATE_STATUSES))
        .order_by(TemplateGeneration.created_at.asc())
        .all()
    )
    active_calls = (
        db.query(ModelCallRecord)
        .filter(ModelCallRecord.status == ModelCallStatus.RUNNING)
        .order_by(ModelCallRecord.started_at.asc(), ModelCallRecord.id.asc())
        .limit(100)
        .all()
    )

    recent_start_rows = (
        db.query(AgentRun.user_id, func.count(AgentRun.id))
        .filter(AgentRun.created_at >= one_minute_ago)
        .group_by(AgentRun.user_id)
        .all()
    )
    starts_by_user = {int(uid): int(count) for uid, count in recent_start_rows}
    starts_total = sum(starts_by_user.values())

    doc_ids = {
        *(int(run.document_id) for run in active_runs),
        *(int(img.document_id) for img in active_images),
        *(int(call.document_id) for call in active_calls if call.document_id is not None),
    }
    doc_titles = (
        {
            int(row[0]): str(row[1] or "未命名推文")
            for row in db.query(Document.id, Document.title).filter(Document.id.in_(doc_ids)).all()
        }
        if doc_ids
        else {}
    )

    chat_model_ids = {
        *(int(run.model_id) for run in active_runs if run.model_id is not None),
        *(int(item.model_id) for item in active_themes),
        *(int(item.model_id) for item in active_templates),
        *(int(call.model_id) for call in active_calls if getattr(call, "model_kind", "chat") == "chat"),
    }
    chat_models_map: dict[int, tuple[str, str]] = {}
    if chat_model_ids:
        rows = (
            db.query(AIModel.id, AIModel.display_name, AIModel.model_name, AIProvider.name)
            .outerjoin(AIProvider, AIProvider.id == AIModel.provider_id)
            .filter(AIModel.id.in_(chat_model_ids))
            .all()
        )
        chat_models_map = {
            int(mid): (str(dname or mname or ""), str(pname or "")) for mid, dname, mname, pname in rows
        }

    # For runs whose model_id wasn't set (legacy in-flight), peek latest running model_call.
    run_model_fallback: dict[str, tuple[int, str, str]] = {}
    for call in active_calls:
        if call.source_id and call.source_id not in run_model_fallback:
            fallback_name, fallback_provider = chat_models_map.get(int(call.model_id), ("", ""))
            run_model_fallback[call.source_id] = (
                int(call.model_id),
                call.model_display_name or call.model_name or fallback_name,
                call.provider_name or fallback_provider,
            )

    groups = db.query(UserGroup).order_by(UserGroup.name.asc(), UserGroup.id.asc()).all()
    group_rule_map = {int(rule.group_id): rule for rule in db.query(GroupConcurrencyRule).all()}
    member_links = db.query(user_group_members.c.group_id, user_group_members.c.user_id).all()
    group_members_map: dict[int, set[int]] = {}
    user_groups_map: dict[int, list[int]] = {}
    for gid, uid in member_links:
        g_int, u_int = int(gid), int(uid)
        group_members_map.setdefault(g_int, set()).add(u_int)
        user_groups_map.setdefault(u_int, []).append(g_int)
    group_name_map = {int(g.id): g.name for g in groups}

    user_rule_map = {int(rule.user_id): rule for rule in db.query(UserConcurrencyRule).all()}
    relevant_user_ids = {
        *(int(run.user_id) for run in active_runs),
        *(int(img.user_id) for img in active_images),
        *(int(item.user_id) for item in active_themes),
        *(int(item.user_id) for item in active_templates),
        *(int(call.user_id) for call in active_calls if call.user_id is not None),
        *starts_by_user.keys(),
        *user_rule_map.keys(),
    }
    users_map = (
        {int(u.id): u for u in db.query(User).filter(User.id.in_(relevant_user_ids)).all()}
        if relevant_user_ids
        else {}
    )

    executing_by_user: dict[int, int] = {}
    waiting_by_user: dict[int, int] = {}
    executing_high = 0
    executing_normal = 0
    run_items: list[RuntimeAgentRunItem] = []
    for run in active_runs:
        run_created_at = database_clock_to_utc(run.created_at, db)
        uid = int(run.user_id)
        user = users_map.get(uid)
        gids = sorted(user_groups_map.get(uid, []))
        run_priority = int(getattr(run, "priority", snapshot.default_user_priority) or snapshot.default_user_priority)
        is_high = run_priority >= snapshot.high_priority_threshold
        if run.status in EXECUTING_AGENT_RUN_STATUSES:
            executing_by_user[uid] = executing_by_user.get(uid, 0) + 1
            if is_high:
                executing_high += 1
            else:
                executing_normal += 1
        elif run.status == AgentRunStatus.WAITING_FOR_INPUT:
            waiting_by_user[uid] = waiting_by_user.get(uid, 0) + 1

        mid = int(run.model_id) if getattr(run, "model_id", None) is not None else None
        mdisplay, pname = chat_models_map.get(mid, ("", "")) if mid is not None else ("", "")
        if not mdisplay and run.id in run_model_fallback:
            fb_id, fb_name, fb_provider = run_model_fallback[run.id]
            mid = mid or fb_id
            mdisplay = fb_name
            pname = pname or fb_provider

        run_items.append(
            RuntimeAgentRunItem(
                run_id=run.id,
                document_id=int(run.document_id),
                document_title=doc_titles.get(int(run.document_id), f"文档 #{run.document_id}"),
                session_id=int(run.session_id),
                user_id=uid,
                username=user.username if user else f"#{uid}",
                display_name=(user.display_name or user.username) if user else f"用户 #{uid}",
                group_names=[group_name_map[gid] for gid in gids if gid in group_name_map],
                priority=run_priority,
                is_high_priority=is_high,
                model_id=mid,
                model_display_name=mdisplay,
                provider_name=pname,
                status=run.status.value,
                last_phase=run.last_phase or "",
                origin_client_ip=run.origin_client_ip or "",
                owner_id=run.owner_id or "",
                created_at=run_created_at,
                heartbeat_at=run.heartbeat_at,
                last_progress_at=run.last_progress_at,
                elapsed_seconds=_elapsed_seconds(run_created_at, now_utc),
            )
        )

    images_by_user: dict[int, int] = {}
    image_items: list[RuntimeImageGenerationItem] = []
    for img in active_images:
        created_at = database_clock_to_utc(img.created_at, db)
        uid = int(img.user_id)
        images_by_user[uid] = images_by_user.get(uid, 0) + 1
        user = users_map.get(uid)
        model_obj = img.model
        provider_obj = model_obj.provider if model_obj is not None else None
        image_items.append(
            RuntimeImageGenerationItem(
                id=img.id,
                document_id=int(img.document_id),
                document_title=doc_titles.get(int(img.document_id), f"文档 #{img.document_id}"),
                user_id=uid,
                username=user.username if user else f"#{uid}",
                display_name=(user.display_name or user.username) if user else f"用户 #{uid}",
                model_id=int(img.model_id),
                model_name=(model_obj.display_name or model_obj.model_name) if model_obj is not None else f"#{img.model_id}",
                provider_name=provider_obj.name if provider_obj is not None else "",
                operation=img.operation.value,
                purpose=img.purpose.value,
                quantity=int(img.quantity),
                status=img.status.value,
                created_at=created_at,
                elapsed_seconds=_elapsed_seconds(created_at, now_utc),
            )
        )

    bg_items: list[RuntimeBackgroundGenerationItem] = []
    for item in active_themes:
        created_at = database_clock_to_utc(item.created_at, db)
        uid = int(item.user_id)
        user = users_map.get(uid)
        mname, _ = chat_models_map.get(int(item.model_id), ("", ""))
        bg_items.append(
            RuntimeBackgroundGenerationItem(
                id=item.id,
                kind="theme",
                title=item.name_hint or (item.brief or "")[:40] or "主题生成",
                user_id=uid,
                username=user.username if user else f"#{uid}",
                display_name=(user.display_name or user.username) if user else f"用户 #{uid}",
                model_id=int(item.model_id),
                model_name=mname or f"#{item.model_id}",
                status=item.status.value,
                progress_message=item.progress_message or item.progress_stage or "",
                created_at=created_at,
                elapsed_seconds=_elapsed_seconds(created_at, now_utc),
            )
        )
    for item in active_templates:
        created_at = database_clock_to_utc(item.created_at, db)
        uid = int(item.user_id)
        user = users_map.get(uid)
        mname, _ = chat_models_map.get(int(item.model_id), ("", ""))
        bg_items.append(
            RuntimeBackgroundGenerationItem(
                id=item.id,
                kind="template",
                title=(item.prompt or "")[:40] or "组件生成",
                user_id=uid,
                username=user.username if user else f"#{uid}",
                display_name=(user.display_name or user.username) if user else f"用户 #{uid}",
                model_id=int(item.model_id),
                model_name=mname or f"#{item.model_id}",
                status=item.status.value,
                progress_message="",
                created_at=created_at,
                elapsed_seconds=_elapsed_seconds(created_at, now_utc),
            )
        )

    call_items: list[RuntimeActiveModelCallItem] = []
    for call in active_calls:
        uid = int(call.user_id) if call.user_id is not None else None
        user = users_map.get(uid) if uid is not None else None
        fb_name, fb_provider = chat_models_map.get(int(call.model_id), ("", ""))
        call_items.append(
            RuntimeActiveModelCallItem(
                id=int(call.id),
                source=call.source.value,
                source_id=call.source_id or "",
                model_kind=getattr(call, "model_kind", "chat") or "chat",
                model_id=int(call.model_id),
                model_name=getattr(call, "model_name", "") or fb_name or f"#{call.model_id}",
                model_display_name=getattr(call, "model_display_name", "") or getattr(call, "model_name", "") or fb_name,
                provider_name=getattr(call, "provider_name", "") or fb_provider,
                endpoint=getattr(call, "endpoint", "") or "",
                is_stream=bool(getattr(call, "is_stream", False)),
                user_id=uid,
                username=getattr(call, "username", "") or (user.username if user else ""),
                user_display_name=getattr(call, "user_display_name", "") or ((user.display_name or user.username) if user else ""),
                document_id=int(call.document_id) if getattr(call, "document_id", None) is not None else None,
                document_title=getattr(call, "document_title", "") or (
                    doc_titles.get(int(call.document_id), "") if getattr(call, "document_id", None) is not None else ""
                ),
                client_ip=getattr(call, "client_ip", "") or "",
                attempt=int(getattr(call, "attempt", 1) or 1),
                turn=getattr(call, "turn", None),
                started_at=call.started_at,
                elapsed_seconds=_elapsed_seconds(call.started_at, now_utc),
            )
        )

    user_usages: list[RuntimeUserUsageItem] = []
    for uid in sorted(relevant_user_ids):
        user = users_map.get(uid)
        if user is None:
            continue
        active_r = executing_by_user.get(uid, 0)
        waiting_r = waiting_by_user.get(uid, 0)
        starts_r = starts_by_user.get(uid, 0)
        images_r = images_by_user.get(uid, 0)
        if active_r == 0 and waiting_r == 0 and starts_r == 0 and images_r == 0 and uid not in user_rule_map:
            continue
        gids = sorted(user_groups_map.get(uid, []))
        group_tuples = [(gid, group_name_map.get(gid, ""), group_rule_map.get(gid)) for gid in gids]
        policy = _build_effective_policy(uid, snapshot, user_rule_map.get(uid), group_tuples)
        user_usages.append(
            RuntimeUserUsageItem(
                user_id=uid,
                username=user.username,
                display_name=user.display_name or user.username,
                group_names=[group_name_map[gid] for gid in gids if gid in group_name_map],
                effective_priority=policy.priority,
                is_high_priority=policy.is_high_priority,
                active_runs=active_r,
                waiting_runs=waiting_r,
                max_concurrent_runs=policy.max_concurrent_runs,
                starts_last_minute=starts_r,
                starts_per_minute=policy.starts_per_minute,
                active_image_generations=images_r,
                max_concurrent_image_generations=policy.max_concurrent_image_generations,
            )
        )
    user_usages.sort(
        key=lambda item: (
            -item.active_runs,
            -item.active_image_generations,
            -item.waiting_runs,
            -item.starts_last_minute,
            -item.effective_priority,
            item.user_id,
        )
    )

    group_usages: list[RuntimeGroupUsageItem] = []
    for group in groups:
        gid = int(group.id)
        members = group_members_map.get(gid, set())
        rule = group_rule_map.get(gid)
        g_active_runs = sum(executing_by_user.get(uid, 0) for uid in members)
        g_active_images = sum(images_by_user.get(uid, 0) for uid in members)
        group_usages.append(
            RuntimeGroupUsageItem(
                group_id=gid,
                group_name=group.name,
                member_count=len(members),
                active_runs=g_active_runs,
                group_max_concurrent_runs=rule.group_max_concurrent_runs if rule else None,
                active_image_generations=g_active_images,
                group_max_concurrent_image_generations=rule.group_max_concurrent_image_generations if rule else None,
                priority=rule.priority if rule else None,
            )
        )
    group_usages.sort(key=lambda item: (-item.active_runs, -item.active_image_generations, item.group_name))

    executing_total = executing_high + executing_normal
    waiting_total = sum(waiting_by_user.values())
    normal_cap = max(1, snapshot.global_max_concurrent_runs - snapshot.high_priority_reserved_slots)
    summary = RuntimeSummaryRead(
        executing_runs=executing_total,
        waiting_for_input_runs=waiting_total,
        global_max_concurrent_runs=snapshot.global_max_concurrent_runs,
        normal_available_slots=max(0, normal_cap - executing_total),
        high_priority_reserved_slots=snapshot.high_priority_reserved_slots,
        high_priority_threshold=snapshot.high_priority_threshold,
        executing_high_priority_runs=executing_high,
        executing_normal_runs=executing_normal,
        active_image_generations=len(image_items),
        global_max_concurrent_image_generations=snapshot.global_max_concurrent_image_generations,
        active_theme_generations=len(active_themes),
        active_template_generations=len(active_templates),
        active_model_calls=len(call_items),
        starts_last_minute_total=starts_total,
    )
    return RuntimeOverviewRead(
        captured_at=now_utc,
        summary=summary,
        active_agent_runs=run_items,
        active_image_generations=image_items,
        active_background_generations=bg_items,
        active_model_calls=call_items,
        user_usages=user_usages,
        group_usages=group_usages,
    )
