"""Materialize external and reusable component images into document-owned storage."""
from __future__ import annotations

import re
from urllib.parse import urlsplit

import httpx
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.storage_config import StorageConfig
from app.models.template_library import TemplateImageAsset
from app.services import local_uploads, oss_client
from app.services.document_images import (
    DocumentImageStorageError,
    StoredDocumentImage,
    delete_tracked_document_image,
    store_tracked_document_image,
)
from app.services.external_fetch import PublicFetchError, fetch_public_image
from app.services.image_localization import (
    ImageLocalizationError,
    ImageLocalizationResult,
    StoredImage,
    localize_html_images,
)
from app.services.template_library import ASSET_URL_PREFIX, TemplateLibraryError, read_asset_bytes


MAX_DOCUMENT_LOCALIZATION_IMAGES = 400
MAX_DOCUMENT_LOCALIZATION_BYTES = 50 * 1024 * 1024
_TEMPLATE_ASSET_ID = re.compile(r"^/api/template-library/assets/([0-9a-fA-F-]{36})$")
_LOCAL_DOCUMENT_PREFIXES = (
    "/api/documents/local-images/",
    "/api/documents/import-assets/",
)


def _storage_if_configured(db: Session) -> StorageConfig | None:
    storage = db.query(StorageConfig).first()
    if not storage or not storage.endpoint or not storage.access_key_id or not storage.access_key_secret_encrypted or not storage.bucket:
        return None
    return storage


def _template_asset_id(source: str) -> str | None:
    path = urlsplit(source).path if source.lower().startswith(("http://", "https://")) else source
    match = _TEMPLATE_ASSET_ID.fullmatch(path)
    return match.group(1) if match else None


def _is_document_local_source(db: Session, source: str) -> bool:
    path = urlsplit(source).path if source.lower().startswith(("http://", "https://")) else source
    if path.startswith(_LOCAL_DOCUMENT_PREFIXES):
        return True
    storage = _storage_if_configured(db)
    return bool(storage and oss_client.storage_object_key_for_url(storage, source))


def _is_public_remote_source(source: str) -> bool:
    parsed = urlsplit(source.strip())
    return parsed.scheme.lower() in {"http", "https"} and bool(parsed.hostname)


async def localize_document_html(
    db: Session,
    document: Document,
    html: str,
    *,
    include_public_remote: bool = True,
) -> ImageLocalizationResult:
    """Copy each non-document image into article storage without mutating the document."""
    document_id = document.id
    storage = _storage_if_configured(db)
    if storage is not None:
        db.expunge(storage)

    template_assets: dict[str, bytes] = {}
    for asset_id in set(re.findall(r"/api/template-library/assets/([0-9a-fA-F-]{36})", html)):
        asset = db.get(TemplateImageAsset, asset_id)
        if asset is None:
            raise ImageLocalizationError("组件图片不存在")
        try:
            template_assets[asset_id] = read_asset_bytes(db, asset, release_db=True)
        except (TemplateLibraryError, local_uploads.LocalUploadError) as exc:
            raise ImageLocalizationError(str(exc) or "组件图片不存在") from exc

    db.commit()

    async def load_image(source: str, client: httpx.AsyncClient):
        asset_id = _template_asset_id(source)
        if asset_id:
            data = template_assets.get(asset_id)
            if data is None:
                raise ImageLocalizationError("组件图片不存在")
            return data, local_uploads.inspect_image(data)
        normalized_source = source.strip().lower()
        if normalized_source.startswith("blob:"):
            raise ImageLocalizationError("检测到浏览器临时图片（blob:），请在编辑器中重新上传该图片")
        if normalized_source.startswith("file:"):
            raise ImageLocalizationError("检测到本机文件图片，请在编辑器中重新上传该图片")
        if not normalized_source.startswith(("data:", "http://", "https://")):
            if source.strip().startswith("//"):
                try:
                    return await fetch_public_image(client, f"https:{source.strip()}", allow_http=True)
                except PublicFetchError as exc:
                    raise ImageLocalizationError(str(exc)) from exc
            raise ImageLocalizationError("图片地址不是可转存的公开 HTTP/HTTPS 链接，请重新上传该图片")
        try:
            return await fetch_public_image(client, source, allow_http=True)
        except PublicFetchError as exc:
            raise ImageLocalizationError(str(exc)) from exc

    def store_image(data: bytes, _image: local_uploads.ImageInfo, source: str) -> StoredImage:
        try:
            persisted = store_tracked_document_image(
                db, data, f"localized-{source.rsplit('/', 1)[-1] or 'image'}",
                document_id=document_id, storage_config=storage,
            )
            return StoredImage(url=persisted.url, handle=persisted)
        except DocumentImageStorageError as exc:
            raise ImageLocalizationError(str(exc)) from exc

    def cleanup_image(persisted: StoredImage) -> None:
        handle = persisted.handle
        if isinstance(handle, StoredDocumentImage):
            delete_tracked_document_image(db, handle, storage_config=storage)

    return await localize_html_images(
        html,
        load_image=load_image,
        store_image=store_image,
        cleanup_image=cleanup_image,
        is_local_source=lambda source: (
            urlsplit(source).path if source.lower().startswith(("http://", "https://")) else source
        ).startswith(_LOCAL_DOCUMENT_PREFIXES)
        or bool(storage and oss_client.storage_object_key_for_url(storage, source))
        or (not include_public_remote and _template_asset_id(source) is None and _is_public_remote_source(source)),
        max_images=MAX_DOCUMENT_LOCALIZATION_IMAGES,
        max_total_bytes=MAX_DOCUMENT_LOCALIZATION_BYTES,
    )


def cleanup_document_localization(db: Session, result: ImageLocalizationResult) -> None:
    for persisted in reversed(result.stored_images):
        if isinstance(persisted.handle, StoredDocumentImage):
            delete_tracked_document_image(db, persisted.handle)
