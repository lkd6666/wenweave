import asyncio
from datetime import datetime, timedelta, timezone
from io import BytesIO
import json
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi import HTTPException, UploadFile
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from starlette.datastructures import Headers
from starlette.requests import Request

import app.models  # noqa: F401
from app.api.routes import documents as document_routes
from app.db.base import Base
from app.models.chat_session import ChatSession
from app.models.document import DocumentSourceType
from app.models.user import User, UserRole
from app.models.web_article_import import WebArticleImport, WebArticleImportAsset
from app.schemas.document import WebArticleImportPreviewRequest
from app.schemas.layout_reference import LayoutCaptureManifest
from app.services import local_uploads
from app.services.external_fetch import PublicFetchError, fetch_public_html, normalize_public_https_url
from app.services.web_article_import import (
    WebArticleImportError,
    WebArticleImportExpiredError,
    cleanup_expired_web_article_imports,
    complete_captured_web_article_import,
    complete_web_article_import,
    create_web_article_capture_session,
    create_web_article_import,
    get_web_article_import_preview_asset,
    web_article_import_preview_payload,
)
from app.services.browser_capture import WechatVerificationRequiredError
from app.services.layout_reference import create_layout_capture_session
from app.services.operation_logs import capture_request_context, with_request_audit_actor


PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"


class WebArticleImportTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.db = self.Session()
        self.user = User(username="importer", display_name="Importer", password_hash="unused", role=UserRole.USER, is_active=True)
        self.other_user = User(username="other", display_name="Other", password_hash="unused", role=UserRole.USER, is_active=True)
        self.db.add_all([self.user, self.other_user])
        self.db.commit()
        self.db.refresh(self.user)
        self.db.refresh(self.other_user)

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def _create(self, source: str, canonical_url: str = "https://example.com/article"):
        image = local_uploads.inspect_image(PNG)
        with patch(
            "app.services.web_article_import.fetch_public_html",
            new=AsyncMock(return_value=(canonical_url, source)),
        ), patch(
            "app.services.web_article_import.fetch_public_image",
            new=AsyncMock(return_value=(PNG, image)),
        ):
            return asyncio.run(create_web_article_import(canonical_url, self.user.id, self.db))

    @staticmethod
    def _capture_complete_request(capture_id: str, **headers: str) -> Request:
        return Request(
            {
                "type": "http",
                "method": "POST",
                "scheme": "https",
                "path": f"/api/documents/link-imports/capture-sessions/{capture_id}/complete",
                "headers": [(key.lower().encode(), value.encode()) for key, value in headers.items()],
                "client": ("127.0.0.1", 1234),
                "server": ("testserver", 443),
            }
        )

    def test_wechat_body_is_sanitized_and_materialized_once(self) -> None:
        source = """
        <html><head><title>忽略的标题</title></head><body>
          <h1 id="activity-name">页面标题</h1><div id="js_content">
            <p onclick="alert(1)" style="color: red; background:url(https://bad.example/x)">正文</p>
            <script>alert(1)</script><iframe src="https://bad.example"></iframe>
            <img data-src="/media/a.png" onerror="alert(1)" alt="示例图">
          </div>
        </body></html>
        """
        import_session, preview_token = self._create(source, "https://mp.weixin.qq.com/s/article")

        self.assertEqual(import_session.title, "页面标题")
        self.assertIn("正文", import_session.html_template)
        self.assertIn("web-article-import://asset/", import_session.html_template)
        self.assertNotIn("onclick", import_session.html_template)
        self.assertNotIn("<script", import_session.html_template)
        self.assertNotIn("iframe", import_session.html_template)
        self.assertNotIn("background:url", import_session.html_template)
        self.assertNotIn("https://mp.weixin.qq.com/s/article", import_session.html_template)

        payload = web_article_import_preview_payload(import_session, preview_token)
        self.assertIn(f"/api/documents/link-imports/{import_session.id}/assets/", payload["preview_html"])
        asset = import_session.assets[0]
        self.assertEqual(
            get_web_article_import_preview_asset(self.db, import_session.id, asset.asset_id, preview_token).data,
            PNG,
        )

        with patch("app.services.web_article_import.store_document_image", return_value="/api/documents/local-images/imported.png"):
            document = complete_web_article_import(import_session.id, self.user, self.db)
        self.assertEqual(document.source_type, DocumentSourceType.WEB)
        self.assertFalse(document.has_source_file)
        self.assertEqual(document.wechat_content_source_url, "")
        self.assertIn("/api/documents/local-images/imported.png", document.current_html)
        self.assertEqual(self.db.query(WebArticleImportAsset).filter_by(import_id=import_session.id).count(), 0)
        self.assertEqual(self.db.query(ChatSession).filter_by(document_id=document.id, is_archived=False).count(), 1)

        repeated = complete_web_article_import(import_session.id, self.user, self.db)
        self.assertEqual(repeated.id, document.id)

    def test_wechat_verification_page_requires_browser_capture(self) -> None:
        source = "<html><body><h2>环境异常</h2><p>当前环境异常，完成验证后即可继续访问。</p></body></html>"
        with patch(
            "app.services.web_article_import.fetch_public_html",
            new=AsyncMock(return_value=("https://mp.weixin.qq.com/s/article", source)),
        ):
            with self.assertRaises(WechatVerificationRequiredError) as raised:
                asyncio.run(create_web_article_import("https://mp.weixin.qq.com/s/article", self.user.id, self.db))
        self.assertEqual(raised.exception.canonical_url, "https://mp.weixin.qq.com/s/article")

        with patch(
            "app.services.web_article_import.fetch_public_html",
            new=AsyncMock(return_value=("https://mp.weixin.qq.com/s/article", source)),
        ):
            with self.assertRaises(HTTPException) as route_error:
                asyncio.run(document_routes.preview_web_article_import(
                    WebArticleImportPreviewRequest(url="https://mp.weixin.qq.com/s/article"),
                    self.user,
                    self.db,
                ))
        self.assertEqual(route_error.exception.status_code, 409)
        self.assertEqual(route_error.exception.detail["code"], "wechat_verification_required")

    def test_browser_capture_builds_import_preview_with_body_background_and_cover_without_remote_fetch(self) -> None:
        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article",
            self.user.id,
            self.db,
        )
        image = local_uploads.inspect_image(PNG)
        body_id = "a" * 32
        background_id = "b" * 32
        cover_id = "c" * 32
        source = f"""
        <div id="js_content">
          <p style="background-image:url(layout-capture://{background_id})">正文</p>
          <img src="layout-capture://{body_id}" alt="正文图">
        </div>
        """
        with patch("app.services.web_article_import.fetch_public_image", new=AsyncMock()) as remote_fetch:
            import_session, preview_token = complete_captured_web_article_import(
                self.db,
                capture_session.id,
                token,
                capture_session.canonical_url,
                source,
                "浏览器导入文章",
                {
                    body_id: (PNG, image),
                    background_id: (PNG, image),
                    cover_id: (PNG, image),
                },
                cover_asset_id=cover_id,
            )
        remote_fetch.assert_not_awaited()
        self.assertEqual(import_session.title, "浏览器导入文章")
        self.assertEqual(import_session.cover_asset_id, cover_id)
        self.assertFalse(import_session.cover_requires_crops)
        self.assertEqual(import_session.image_count, 1)
        self.assertEqual(import_session.imported_image_count, 1)
        self.assertEqual(import_session.external_image_count, 0)
        self.assertIn(f"web-article-import://asset/{body_id}", import_session.html_template)
        self.assertIn(f"web-article-import://asset/{background_id}", import_session.html_template)
        self.assertNotIn("layout-capture://", import_session.html_template)
        preview = web_article_import_preview_payload(import_session, preview_token)
        self.assertIn(f"/api/documents/link-imports/{import_session.id}/assets/{cover_id}", preview["cover_preview_url"])

        with patch(
            "app.services.web_article_import.store_document_image",
            side_effect=lambda _db, _data, filename: f"/api/documents/local-images/{filename}",
        ):
            document = complete_web_article_import(import_session.id, self.user, self.db)
        self.assertIn("/api/documents/local-images/web-article-", document.current_html)
        self.assertIn(cover_id, document.wechat_cover_url)
        self.assertEqual(document.wechat_pic_crop_235_1, "")
        self.assertEqual(document.wechat_pic_crop_1_1, "")

        with self.assertRaisesRegex(WebArticleImportExpiredError, "已使用"):
            complete_captured_web_article_import(
                self.db,
                capture_session.id,
                token,
                capture_session.canonical_url,
                '<div id="js_content"><p>重放</p></div>',
                "重放",
                {},
            )

    def test_browser_capture_route_attributes_audit_to_verified_session_owner(self) -> None:
        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article",
            self.user.id,
            self.db,
        )
        request = self._capture_complete_request(capture_session.id)
        context = asyncio.run(capture_request_context(request))
        self.assertIsNotNone(context)
        assert context is not None
        self.assertIsNone(context.actor_user_id)

        result = asyncio.run(
            document_routes.complete_web_article_browser_capture(
                capture_session.id,
                request,
                source_html='<div id="js_content"><p>正文</p></div>',
                title="浏览器导入文章",
                manifest=json.dumps({"url": capture_session.canonical_url, "assets": []}),
                files=[],
                capture_token=token,
                db=self.db,
            )
        )

        self.assertEqual(result["title"], "浏览器导入文章")
        attributed = with_request_audit_actor(context, request)
        self.assertEqual(attributed.actor_user_id, self.user.id)
        self.assertEqual(attributed.actor_username, self.user.username)

    def test_browser_capture_route_ignores_only_assets_filtered_out_of_the_article(self) -> None:
        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article", self.user.id, self.db,
        )
        body_id, cover_id, removed_id, unwrapped_id = (char * 32 for char in "abcd")
        source = f"""
        <div id="js_content">
          <picture style="background-image:url(layout-capture://{unwrapped_id})">
            <img src="layout-capture://{body_id}">
          </picture>
          <form><img src="layout-capture://{removed_id}"><img src="layout-capture://{cover_id}"></form>
        </div>
        """
        asset_ids = [body_id, cover_id, removed_id, unwrapped_id]
        result = asyncio.run(
            document_routes.complete_web_article_browser_capture(
                capture_session.id,
                self._capture_complete_request(capture_session.id),
                source_html=source,
                title="包含被过滤图片的文章",
                manifest=json.dumps({
                    "url": capture_session.canonical_url,
                    "cover_asset_id": cover_id,
                    "assets": [
                        {"asset_id": asset_id, "content_type": "image/png", "size": len(PNG)}
                        for asset_id in asset_ids
                    ],
                }),
                files=[
                    UploadFile(BytesIO(PNG), filename=f"{asset_id}.png", headers=Headers({"content-type": "image/png"}))
                    for asset_id in asset_ids
                ],
                capture_token=token,
                db=self.db,
            )
        )

        self.assertEqual(result["image_count"], 1)
        self.assertIn(f"/assets/{body_id}", result["preview_html"])
        self.assertIn(f"/assets/{cover_id}", result["cover_preview_url"])
        self.assertTrue(any("2 个" in warning for warning in result["warnings"]))
        stored = self.db.query(WebArticleImportAsset).filter_by(import_id=result["id"]).all()
        self.assertEqual({asset.asset_id for asset in stored}, {body_id, cover_id})

    def test_invalid_capture_token_cannot_set_audit_actor_from_request_headers(self) -> None:
        capture_session, _ = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article",
            self.user.id,
            self.db,
        )
        request = self._capture_complete_request(capture_session.id, **{"x-user-id": str(self.other_user.id)})
        context = asyncio.run(capture_request_context(request))
        self.assertIsNotNone(context)
        assert context is not None

        with self.assertRaises(HTTPException) as raised:
            asyncio.run(
                document_routes.complete_web_article_browser_capture(
                    capture_session.id,
                    request,
                    source_html='<div id="js_content"><p>正文</p></div>',
                    title="伪造用户",
                    manifest=json.dumps({"url": capture_session.canonical_url, "assets": []}),
                    files=[],
                    capture_token="invalid-capture-token-value",
                    db=self.db,
                )
            )

        self.assertEqual(raised.exception.status_code, 409)
        self.assertIsNone(with_request_audit_actor(context, request).actor_user_id)

    def test_browser_capture_rejects_wrong_purpose_and_mismatched_assets(self) -> None:
        layout_session, layout_token = create_layout_capture_session(
            "https://mp.weixin.qq.com/s/article",
            self.user.id,
            self.db,
        )
        with self.assertRaisesRegex(WebArticleImportExpiredError, "用途不匹配"):
            complete_captured_web_article_import(
                self.db,
                layout_session.id,
                layout_token,
                layout_session.canonical_url,
                '<div id="js_content"><p>正文</p></div>',
                "错用途",
                {},
            )

        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article",
            self.user.id,
            self.db,
        )
        image = local_uploads.inspect_image(PNG)
        asset_id = "d" * 32
        body = '<div id="js_content"><p>正文</p></div>'
        cases = [
            (body, {asset_id: (PNG, image)}, None),
            (f'<div id="js_content"><img src="layout-capture://{asset_id}"></div>', {}, None),
            (body, {}, asset_id),
        ]
        for source, assets, cover_id in cases:
            with self.subTest(source=source, asset_ids=assets.keys(), cover_id=cover_id):
                with self.assertRaisesRegex(WebArticleImportError, "清单"):
                    complete_captured_web_article_import(
                        self.db, capture_session.id, token, capture_session.canonical_url,
                        source, "素材不匹配", assets, cover_asset_id=cover_id,
                    )

    def test_browser_capture_missing_cover_warns_without_blocking_preview(self) -> None:
        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article",
            self.user.id,
            self.db,
        )
        import_session, _ = complete_captured_web_article_import(
            self.db,
            capture_session.id,
            token,
            capture_session.canonical_url,
            '<div id="js_content"><p>正文</p></div>',
            "无封面文章",
            {},
        )
        self.assertIsNone(import_session.cover_asset_id)
        self.assertIn("手动上传", import_session.warnings_json)

    def test_browser_capture_accepts_image_heavy_articles_within_safe_limits(self) -> None:
        image = local_uploads.inspect_image(PNG)
        asset_ids = [f"{index:032x}" for index in range(81)]
        manifest = LayoutCaptureManifest(
            url="https://mp.weixin.qq.com/s/article",
            assets=[
                {"asset_id": asset_id, "content_type": "image/png", "size": len(PNG)}
                for asset_id in asset_ids
            ],
        )
        self.assertEqual(len(manifest.assets), len(asset_ids))

        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article",
            self.user.id,
            self.db,
        )
        source = '<div id="js_content">' + ''.join(
            f'<img src="layout-capture://{asset_id}">' for asset_id in asset_ids
        ) + '</div>'
        import_session, _ = complete_captured_web_article_import(
            self.db,
            capture_session.id,
            token,
            capture_session.canonical_url,
            source,
            "多素材文章",
            {asset_id: (PNG, image) for asset_id in asset_ids},
        )

        self.assertEqual(import_session.image_count, len(asset_ids))
        self.assertEqual(import_session.imported_image_count, len(asset_ids))

    def test_browser_capture_preserves_safe_static_svg_without_executable_content(self) -> None:
        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article",
            self.user.id,
            self.db,
        )
        source = """
        <div id="js_content"><p>正文</p>
          <svg viewBox="0 0 10 10" role="img" aria-label="示意图" onclick="alert(1)">
            <defs><linearGradient id="gradient"><stop offset="0%" stop-color="#fff"/></linearGradient>
            <filter id="blur"><feGaussianBlur stdDeviation="1"/></filter></defs>
            <path d="M0 0 L10 10" stroke="url(#gradient)" filter="url(#blur)" onload="alert(2)"/>
            <script>alert(3)</script><foreignObject>危险内容</foreignObject>
          </svg>
        </div>
        """
        import_session, _ = complete_captured_web_article_import(
            self.db,
            capture_session.id,
            token,
            capture_session.canonical_url,
            source,
            "矢量图文章",
            {},
        )

        html = import_session.html_template.lower()
        self.assertIn("<svg", html)
        self.assertIn("<path", html)
        self.assertIn("<filter", html)
        self.assertIn("url(#gradient)", html)
        self.assertNotIn("onclick", html)
        self.assertNotIn("onload", html)
        self.assertNotIn("<script", html)
        self.assertNotIn("foreignobject", html)

    def test_browser_capture_preserves_root_styles_classes_and_svg_picture_resources(self) -> None:
        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article", self.user.id, self.db,
        )
        asset_id = "a" * 32
        image = local_uploads.inspect_image(PNG)
        source = (
            '<div id="js_content" class="article original" style="--accent:#123456;display:flex;gap:2%;color:var(--accent)" onclick="alert(1)">'
            '<section style="width:32%;mask-image:url(layout-capture://' + asset_id + ')">'
            '<svg viewBox="0 0 10 10"><image href="layout-capture://' + asset_id + '" width="10" height="10" onload="alert(2)"/></svg>'
            '</section></div>'
        )
        import_session, _ = complete_captured_web_article_import(
            self.db, capture_session.id, token, capture_session.canonical_url,
            source, "原始 HTML", {asset_id: (PNG, image)},
        )
        rendered = import_session.html_template
        self.assertIn('class="article original"', rendered)
        self.assertIn("--accent:#123456", rendered)
        self.assertIn("width:32%", rendered)
        self.assertIn("display:flex", rendered)
        self.assertIn("mask-image:url", rendered)
        self.assertIn('<image', rendered)
        self.assertIn(f'href="web-article-import://asset/{asset_id}"', rendered)
        self.assertNotIn("onclick", rendered)
        self.assertNotIn("onload", rendered)
        self.assertEqual(import_session.image_count, 1)

    def test_capture_keeps_case_sensitive_variables_quoted_values_and_long_author_styles(self) -> None:
        capture_session, token = create_web_article_capture_session(
            "https://mp.weixin.qq.com/s/article", self.user.id, self.db,
        )
        long_value = "x" * 5000
        source = (
            '<div id="js_content" style="--Accent:#123456">'
            '<p style="--Copy:\'first;last\';--Long:' + long_value + ';color:var(--Accent);display:none">正文</p>'
            '<svg viewBox="0 0 10 10"><path d="M0 0' + ' L1 1' * 900 + '"/></svg></div>'
        )
        import_session, _ = complete_captured_web_article_import(
            self.db, capture_session.id, token, capture_session.canonical_url,
            source, "作者声明", {},
        )
        rendered = import_session.html_template
        self.assertIn("--Accent:#123456", rendered)
        self.assertIn("--Copy:'first;last'", rendered)
        self.assertIn("--Long:" + long_value, rendered)
        self.assertIn("color:var(--Accent)", rendered)
        self.assertIn("display:none", rendered)
        self.assertIn('d="M0 0' + ' L1 1' * 900 + '"', rendered)

    def test_failed_https_image_remains_an_external_link_with_a_warning(self) -> None:
        source = "<html><body><article><h1>文章</h1><p>正文</p><img src=\"https://images.example.com/fail.png\"></article></body></html>"
        with patch(
            "app.services.web_article_import.fetch_public_html",
            new=AsyncMock(return_value=("https://example.com/article", source)),
        ), patch(
            "app.services.web_article_import.fetch_public_image",
            new=AsyncMock(side_effect=PublicFetchError("图片无法访问（HTTP 403）")),
        ):
            import_session, _ = asyncio.run(create_web_article_import("https://example.com/article", self.user.id, self.db))

        self.assertEqual(import_session.imported_image_count, 0)
        self.assertEqual(import_session.external_image_count, 1)
        self.assertIn("https://images.example.com/fail.png", import_session.html_template)
        self.assertIn("保留原始外链", import_session.warnings_json)

    def test_generic_page_cover_is_materialized_with_both_default_crops(self) -> None:
        source = """
        <html><head><meta property="og:image" content="/images/cover.png"></head>
        <body><article><h1>通用页面</h1><p>正文</p></article></body></html>
        """
        import_session, preview_token = self._create(source)

        self.assertIsNotNone(import_session.cover_asset_id)
        self.assertTrue(import_session.cover_requires_crops)
        preview = web_article_import_preview_payload(import_session, preview_token)
        self.assertIn(import_session.cover_asset_id or "", preview["cover_preview_url"] or "")

        with patch(
            "app.services.web_article_import.store_document_image",
            side_effect=lambda _db, _data, filename: f"/api/documents/local-images/{filename}",
        ):
            document = complete_web_article_import(import_session.id, self.user, self.db)

        self.assertIn("web-article-", document.wechat_cover_url)
        self.assertEqual(document.wechat_pic_crop_235_1, "0_0.287234_1_0.712766")
        self.assertEqual(document.wechat_pic_crop_1_1, "0_0_1_1")
        self.assertEqual(document.wechat_content_source_url, "")
        self.assertNotIn("https://example.com/article", document.current_html)

    def test_wechat_cover_is_imported_without_default_crops(self) -> None:
        source = """
        <html><head><meta property="og:image" content="https://images.example.com/meta-cover.png"></head>
        <body>
          <div id="js_cover"><img data-src="https://images.example.com/wechat-cover.png"></div>
          <div id="js_content"><p>公众号正文</p></div>
        </body></html>
        """
        requested_sources: list[str] = []
        image = local_uploads.inspect_image(PNG)

        async def fetch_image(_client, source: str, _canonical_url: str):
            requested_sources.append(source)
            return PNG, image

        with patch(
            "app.services.web_article_import.fetch_public_html",
            new=AsyncMock(return_value=("https://mp.weixin.qq.com/s/article", source)),
        ), patch(
            "app.services.web_article_import.fetch_public_image",
            new=fetch_image,
        ):
            import_session, _ = asyncio.run(
                create_web_article_import("https://mp.weixin.qq.com/s/article", self.user.id, self.db)
            )

        self.assertIsNotNone(import_session.cover_asset_id)
        self.assertFalse(import_session.cover_requires_crops)
        self.assertIn("https://images.example.com/wechat-cover.png", requested_sources)
        self.assertNotIn("https://images.example.com/meta-cover.png", requested_sources)
        with patch(
            "app.services.web_article_import.store_document_image",
            return_value="/api/documents/local-images/wechat-cover.png",
        ):
            document = complete_web_article_import(import_session.id, self.user, self.db)

        self.assertEqual(document.wechat_cover_url, "/api/documents/local-images/wechat-cover.png")
        self.assertEqual(document.wechat_pic_crop_235_1, "")
        self.assertEqual(document.wechat_pic_crop_1_1, "")

    def test_cover_fetch_failure_warns_without_blocking_body_import(self) -> None:
        source = """
        <html><head><meta property="og:image" content="https://images.example.com/cover.png"></head>
        <body><article><h1>文章</h1><p>正文</p></article></body></html>
        """
        with patch(
            "app.services.web_article_import.fetch_public_html",
            new=AsyncMock(return_value=("https://example.com/article", source)),
        ), patch(
            "app.services.web_article_import.fetch_public_image",
            new=AsyncMock(side_effect=PublicFetchError("图片无法访问（HTTP 403）")),
        ):
            import_session, _ = asyncio.run(create_web_article_import("https://example.com/article", self.user.id, self.db))

        self.assertIsNone(import_session.cover_asset_id)
        self.assertIn("封面无法保存", import_session.warnings_json)
        document = complete_web_article_import(import_session.id, self.user, self.db)
        self.assertEqual(document.wechat_cover_url, "")

    def test_session_is_user_scoped_and_expired_rows_are_cleaned(self) -> None:
        import_session, _ = self._create("<html><body><article><p>正文</p></article></body></html>")
        import_id = import_session.id
        with self.assertRaises(WebArticleImportError):
            complete_web_article_import(import_id, self.other_user, self.db)

        import_session.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        self.db.commit()
        self.assertEqual(cleanup_expired_web_article_imports(self.db), 1)
        self.assertIsNone(self.db.get(WebArticleImport, import_id))

    def test_external_fetch_only_accepts_public_https_addresses(self) -> None:
        self.assertEqual(normalize_public_https_url("https://Example.com/path#fragment"), "https://example.com/path")
        for value in ("http://example.com", "https://127.0.0.1/a", "https://user:secret@example.com/a"):
            with self.assertRaises(PublicFetchError):
                normalize_public_https_url(value)

    def test_external_fetch_rechecks_redirects_and_requires_html(self) -> None:
        real_client = httpx.AsyncClient

        def redirect_handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(302, headers={"location": "https://127.0.0.1/private"}, request=request)

        with patch(
            "app.services.external_fetch.httpx.AsyncClient",
            side_effect=lambda **kwargs: real_client(transport=httpx.MockTransport(redirect_handler), **kwargs),
        ), patch("app.services.external_fetch.ensure_public_host", new=AsyncMock(return_value=("93.184.216.34",))):
            with self.assertRaisesRegex(PublicFetchError, "本机或内网"):
                asyncio.run(fetch_public_html("https://example.com/article"))

        def pdf_handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=b"%PDF-", request=request)

        with patch(
            "app.services.external_fetch.httpx.AsyncClient",
            side_effect=lambda **kwargs: real_client(transport=httpx.MockTransport(pdf_handler), **kwargs),
        ), patch("app.services.external_fetch.ensure_public_host", new=AsyncMock(return_value=("93.184.216.34",))):
            with self.assertRaisesRegex(PublicFetchError, "不是 HTML"):
                asyncio.run(fetch_public_html("https://example.com/document"))


if __name__ == "__main__":
    unittest.main()
