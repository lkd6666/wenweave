from __future__ import annotations

from collections import OrderedDict
from collections.abc import Callable, Sequence
from datetime import datetime, timezone
from html import escape
from html.parser import HTMLParser
from threading import Lock
from types import SimpleNamespace
from time import monotonic
from typing import Literal
from uuid import uuid4

from sqlalchemy import update
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import set_committed_value

from app.models.image_generation import (
    GeneratedImageAsset,
    ImageGeneration,
    ImageLibraryAsset,
    ImageLibraryMode,
    ImageLibrarySettings,
    ImageLibrarySource,
)
from app.models.storage_config import StorageConfig
from app.models.document_import import DocumentImport, DocumentImportAsset, DocumentImportStatus
from app.models.document import Document
from app.models.user import User
from app.services import oss_client
from app.services.document_images import StoredDocumentImage
from app.services.document_images import store_tracked_document_image
from app.services import local_uploads


IMAGE_LIBRARY_SETTINGS_ID = 1
_OSS_IMPORT_PREFIX = "yibanpaiban/direct-imports/"
_SIGNED_URL_CACHE_TTL_SECONDS = 5 * 60
_SIGNED_URL_CACHE_MAX_ITEMS = 4096
_DEFAULT_IMPORT_FAILURE_BACKOFF_SECONDS = 30 * 60
_signed_read_url_cache: OrderedDict[tuple[int, str, str], tuple[float, str]] = OrderedDict()
_signed_read_url_cache_lock = Lock()


class _ImageSourceParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.sources: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() != "img":
            return
        source = dict(attrs).get("src")
        if source:
            self.sources.append(source)


def get_or_create_settings_with_flag(db: Session) -> tuple[ImageLibrarySettings, bool]:
    settings = db.get(ImageLibrarySettings, IMAGE_LIBRARY_SETTINGS_ID)
    if settings is None:
        settings = ImageLibrarySettings(id=IMAGE_LIBRARY_SETTINGS_ID, mode=ImageLibraryMode.PERSONAL)
        db.add(settings)
        db.flush()
        return settings, True
    return settings, False


def get_or_create_settings(db: Session) -> ImageLibrarySettings:
    settings, _ = get_or_create_settings_with_flag(db)
    return settings


def library_mode(db: Session) -> ImageLibraryMode:
    return get_or_create_settings(db).mode


def _cached_signed_read_url(storage: StorageConfig, object_key: str) -> str:
    """Avoid generating a different private URL for every gallery refresh.

    The underlying image URLs are intentionally long-lived, but a fresh
    signature changes the query string and prevents the browser from reusing
    its image cache. Keep the server-issued URL stable for a short interval;
    storage edits invalidate the cache through ``updated_at``.
    """
    cache_key = (storage.id, storage.updated_at.isoformat() if storage.updated_at else "", object_key)
    now = monotonic()
    with _signed_read_url_cache_lock:
        cached = _signed_read_url_cache.get(cache_key)
        if cached and cached[0] > now:
            _signed_read_url_cache.move_to_end(cache_key)
            return cached[1]

    url = oss_client.sign_read_url(storage, object_key, oss_client.IMAGE_URL_EXPIRE_SECONDS)
    with _signed_read_url_cache_lock:
        _signed_read_url_cache[cache_key] = (now + _SIGNED_URL_CACHE_TTL_SECONDS, url)
        _signed_read_url_cache.move_to_end(cache_key)
        while len(_signed_read_url_cache) > _SIGNED_URL_CACHE_MAX_ITEMS:
            _signed_read_url_cache.popitem(last=False)
    return url


def refreshed_asset_url(
    db: Session,
    asset: ImageLibraryAsset,
    *,
    storage: StorageConfig | None = None,
    storage_loaded: bool = False,
) -> str:
    if asset.storage_mode != "oss":
        return asset.url
    resolved_storage = storage if storage_loaded else db.query(StorageConfig).first()
    if resolved_storage is None:
        return asset.url
    try:
        return _cached_signed_read_url(resolved_storage, asset.object_key)
    except Exception:
        return asset.url


def asset_payload(
    db: Session,
    asset: ImageLibraryAsset,
    user: User,
    mode: ImageLibraryMode | None = None,
    *,
    storage: StorageConfig | None = None,
    storage_loaded: bool = False,
    owner_name: str | None = None,
) -> dict:
    active_mode = mode or library_mode(db)
    if owner_name is None:
        owner = db.get(User, asset.owner_id)
        resolved_owner_name = (owner.display_name or owner.username) if owner else "已删除用户"
    else:
        resolved_owner_name = owner_name
    return {
        "id": asset.id,
        "owner_id": asset.owner_id,
        "owner_name": resolved_owner_name,
        "document_id": asset.document_id,
        "generation_id": asset.generation_id,
        "generated_asset_id": asset.generated_asset_id,
        "name": asset.name,
        "source": asset.source.value if hasattr(asset.source, "value") else str(asset.source),
        "url": refreshed_asset_url(db, asset, storage=storage, storage_loaded=storage_loaded),
        "content_type": asset.content_type,
        "size": asset.size,
        "width": asset.width,
        "height": asset.height,
        "is_shared": bool(asset.is_shared),
        "can_manage": active_mode == ImageLibraryMode.SHARED or asset.owner_id == user.id,
        "created_at": asset.created_at,
        # Compatibility for assets inserted through the legacy nullable
        # ``updated_at`` column before its MySQL default was repaired.
        "updated_at": asset.updated_at or asset.created_at,
    }


def asset_payloads(
    db: Session,
    assets: Sequence[ImageLibraryAsset],
    user: User,
    mode: ImageLibraryMode | None = None,
) -> list[dict]:
    """Serialize library assets in batch without N+1 StorageConfig/User queries."""
    if not assets:
        return []
    active_mode = mode or library_mode(db)
    has_oss = any(asset.storage_mode == "oss" for asset in assets)
    storage = db.query(StorageConfig).first() if has_oss else None
    owner_ids = {asset.owner_id for asset in assets if asset.owner_id is not None}
    owner_names: dict[int, str] = {}
    if owner_ids:
        rows = db.query(User.id, User.display_name, User.username).filter(User.id.in_(owner_ids)).all()
        owner_names = {user_id: (display_name or username) for user_id, display_name, username in rows}
    return [
        asset_payload(
            db,
            asset,
            user,
            active_mode,
            storage=storage,
            storage_loaded=True,
            owner_name=owner_names.get(asset.owner_id, "已删除用户"),
        )
        for asset in assets
    ]


def create_library_asset(
    db: Session,
    *,
    owner_id: int,
    stored: StoredDocumentImage,
    content_type: str,
    size: int,
    width: int,
    height: int,
    name: str,
    source: ImageLibrarySource,
    document_id: int | None = None,
    generation_id: str = "",
    generated_asset_id: str = "",
    is_shared: bool | None = None,
) -> ImageLibraryAsset:
    if generated_asset_id:
        existing = db.query(ImageLibraryAsset).filter(ImageLibraryAsset.generated_asset_id == generated_asset_id).first()
        if existing is not None:
            return existing
    now = datetime.now(timezone.utc)
    asset = ImageLibraryAsset(
        id=str(uuid4()),
        owner_id=owner_id,
        document_id=document_id,
        generation_id=generation_id,
        generated_asset_id=generated_asset_id,
        name=(name.strip() or "图片")[:256],
        source=source,
        object_key=stored.object_key,
        storage_mode=stored.storage_mode,
        url=stored.url,
        content_type=content_type,
        size=size,
        width=width,
        height=height,
        is_shared=library_mode(db) == ImageLibraryMode.SHARED if is_shared is None else is_shared,
        updated_at=now,
    )
    db.add(asset)
    return asset


def ensure_generated_asset_in_library(
    db: Session,
    generation: ImageGeneration,
    generated: GeneratedImageAsset,
    *,
    is_shared: bool | None = None,
) -> ImageLibraryAsset:
    return create_library_asset(
        db,
        owner_id=generation.user_id,
        document_id=generation.document_id,
        generation_id=generation.id,
        generated_asset_id=generated.id,
        name=(generated.revised_prompt or generation.prompt or "AI 生成图片")[:256],
        source=ImageLibrarySource.AI,
        stored=StoredDocumentImage(
            url=generated.url,
            object_key=generated.object_key,
            storage_mode=generated.storage_mode,
        ),
        content_type=generated.content_type,
        size=generated.size,
        width=generated.width,
        height=generated.height,
        is_shared=is_shared,
    )


def soft_delete(asset: ImageLibraryAsset) -> None:
    asset.deleted_at = datetime.now(timezone.utc)


def _is_temporary_import_key(object_key: str) -> bool:
    return object_key.startswith(("local/direct-imports/", _OSS_IMPORT_PREFIX))


def _replace_image_url_reference(html: str, old_url: str, new_url: str) -> str:
    # HTMLParser decodes entities in src attributes. Match the encoded form
    # too, or signed URLs containing &amp; keep re-registering old imports.
    return html.replace(escape(old_url, quote=True), escape(new_url, quote=True)).replace(old_url, new_url)


def _extract_oss_image_keys(html: str, storage: StorageConfig) -> set[str]:
    if not html:
        return set()
    parser = _ImageSourceParser()
    parser.feed(html)
    parser.close()
    keys: set[str] = set()
    for source in parser.sources:
        key = oss_client.storage_object_key_for_url(storage, source)
        if key:
            keys.add(key)
    return keys


def _replace_document_import_image(
    db: Session,
    document: Document | None,
    old_key: str,
    old_url: str,
    stored: StoredDocumentImage,
    storage: StorageConfig | None,
    *,
    import_asset: DocumentImportAsset | None = None,
) -> bool:
    if document is None:
        return False
    original_html = document.current_html or ""
    html = original_html
    local_import_url: str | None = None
    if old_key.startswith("local/direct-imports/"):
        resolved_import_asset = import_asset or (
            db.query(DocumentImportAsset).filter(DocumentImportAsset.object_key == old_key).first()
        )
        if resolved_import_asset is not None:
            local_import_url = f"/api/documents/import-assets/{resolved_import_asset.id}"

    if html:
        # Preserve crop/source attributes and any other references that use the
        # exact URL persisted during import.
        if old_url:
            html = _replace_image_url_reference(html, old_url, stored.url)
        if local_import_url:
            html = _replace_image_url_reference(html, local_import_url, stored.url)
        elif storage is not None and not old_key.startswith("local/direct-imports/"):
            parser = _ImageSourceParser()
            parser.feed(html)
            parser.close()
            for source in parser.sources:
                if oss_client.storage_object_key_for_url(storage, source) == old_key:
                    html = _replace_image_url_reference(html, source, stored.url)

    original_cover = document.wechat_cover_url or ""
    cover = original_cover
    if cover and len(stored.url) <= 2048:
        if old_url and cover == old_url:
            cover = stored.url
        elif local_import_url and cover == local_import_url:
            cover = stored.url
        elif storage is not None and not old_key.startswith("local/direct-imports/"):
            if oss_client.storage_object_key_for_url(storage, cover) == old_key:
                cover = stored.url

    values: dict[str, object] = {}
    if html != original_html:
        values["current_html"] = html
    if cover != original_cover:
        values["wechat_cover_url"] = cover
    if not values:
        return False

    # Preserve Document.updated_at when background promotion silently swaps
    # temporary direct-import image URLs for durable storage URLs.
    values["updated_at"] = Document.updated_at
    db.execute(
        update(Document)
        .where(Document.id == document.id)
        .values(**values)
        .execution_options(synchronize_session=False)
    )
    if "current_html" in values:
        set_committed_value(document, "current_html", html)
    if "wechat_cover_url" in values:
        set_committed_value(document, "wechat_cover_url", cover)
    return True


def _promote_temporary_library_asset_status(
    db: Session,
    asset: ImageLibraryAsset,
    document: Document | None,
    storage: StorageConfig | None,
    *,
    import_asset: DocumentImportAsset | None = None,
) -> Literal["promoted", "skipped", "failed"]:
    if not _is_temporary_import_key(asset.object_key):
        return "skipped"

    asset_id = asset.id
    document_id = document.id if document is not None else None
    old_key = asset.object_key
    old_url = asset.url
    asset_name = asset.name or "image"
    asset_storage_mode = asset.storage_mode
    import_asset_id = import_asset.id if import_asset is not None else None
    storage_snapshot = None if storage is None else SimpleNamespace(**{
        name: getattr(storage, name)
        for name in (
            "endpoint", "bucket", "access_key_id", "access_key_secret_encrypted",
            "provider", "region_or_zone", "upload_endpoint", "custom_domain",
        )
    })
    if document_id is not None:
        from app.models.agent_run import AgentRun, AgentRunStatus

        db.flush()
        locked_document = (
            db.query(Document).filter(Document.id == document_id)
            .populate_existing().with_for_update().first()
        )
        if locked_document is None:
            document_id = None
        elif db.query(AgentRun.id).filter(
            AgentRun.document_id == document_id,
            AgentRun.status.in_([
                AgentRunStatus.PENDING,
                AgentRunStatus.RUNNING,
                AgentRunStatus.WAITING_FOR_INPUT,
                AgentRunStatus.CANCELLING,
            ]),
        ).with_for_update().first() is not None:
            return "skipped"
        else:
            import_asset_id = import_asset_id or db.query(DocumentImportAsset.id).filter(
                DocumentImportAsset.object_key == old_key
            ).scalar()
            db.commit()
    else:
        db.flush()
        db.commit()
    if asset_storage_mode == "oss":
        if storage_snapshot is None:
            return "failed"
        try:
            data = oss_client.get_object_bytes(storage_snapshot, old_key)
        except Exception:
            return "failed"
    else:
        try:
            data = local_uploads.local_path(old_key).read_bytes()
        except (OSError, local_uploads.LocalUploadError):
            return "failed"

    try:
        image = local_uploads.inspect_image(data)
        stored = store_tracked_document_image(
            db, data, asset_name, storage_config=storage_snapshot,
        )
    except (local_uploads.LocalUploadError, OSError, ValueError):
        return "failed"

    document = None
    if document_id is not None:
        document = (
            db.query(Document).filter(Document.id == document_id)
            .populate_existing().with_for_update().first()
        )
        active_run = db.query(AgentRun.id).filter(
            AgentRun.document_id == document_id,
            AgentRun.status.in_([
                AgentRunStatus.PENDING,
                AgentRunStatus.RUNNING,
                AgentRunStatus.WAITING_FOR_INPUT,
                AgentRunStatus.CANCELLING,
            ]),
        ).with_for_update().first() if document is not None else None
        if document is None or active_run is not None:
            db.rollback()
            try:
                if stored.storage_mode == "local":
                    local_uploads.delete(stored.object_key)
                elif storage_snapshot is not None:
                    oss_client.delete_object(storage_snapshot, stored.object_key)
            except Exception:
                pass
            return "skipped"

    asset = db.get(ImageLibraryAsset, asset_id, with_for_update=True)
    if asset is None or asset.object_key != old_key:
        db.rollback()
        try:
            if stored.storage_mode == "local":
                local_uploads.delete(stored.object_key)
            elif storage_snapshot is not None:
                oss_client.delete_object(storage_snapshot, stored.object_key)
        except Exception:
            pass
        return "skipped"

    asset.object_key = stored.object_key
    asset.storage_mode = stored.storage_mode
    asset.url = stored.url
    asset.content_type = image.content_type
    asset.size = len(data)
    asset.width = image.width
    asset.height = image.height
    resolved_import_asset = db.get(DocumentImportAsset, import_asset_id) if import_asset_id else None
    _replace_document_import_image(
        db, document, old_key, old_url, stored, storage_snapshot,
        import_asset=resolved_import_asset,
    )
    if resolved_import_asset is not None and stored.object_key != old_key:
        conflict = db.query(DocumentImportAsset.id).filter(
            DocumentImportAsset.object_key == stored.object_key,
            DocumentImportAsset.id != resolved_import_asset.id,
        ).first()
        if conflict is None:
            resolved_import_asset.object_key = stored.object_key
    return "promoted"


def _promote_temporary_library_asset(
    db: Session,
    asset: ImageLibraryAsset,
    document: Document | None,
    storage: StorageConfig | None,
) -> bool:
    return _promote_temporary_library_asset_status(db, asset, document, storage) == "promoted"


def backfill_generated_assets(db: Session) -> int:
    rows = (
        db.query(GeneratedImageAsset, ImageGeneration)
        .join(ImageGeneration, ImageGeneration.id == GeneratedImageAsset.generation_id)
        .outerjoin(ImageLibraryAsset, ImageLibraryAsset.generated_asset_id == GeneratedImageAsset.id)
        .filter(ImageLibraryAsset.id.is_(None))
        .limit(100)
        .all()
    )
    for generated, generation in rows:
        ensure_generated_asset_in_library(db, generation, generated, is_shared=False)
    if rows:
        db.commit()
    return len(rows)


def _is_backed_off(failed_retry_after: dict[str, float] | None, object_key: str, now: float) -> bool:
    if failed_retry_after is None:
        return False
    retry_at = failed_retry_after.get(object_key)
    if retry_at is None:
        return False
    if retry_at <= now:
        failed_retry_after.pop(object_key, None)
        return False
    return True


def _record_backoff(failed_retry_after: dict[str, float] | None, object_key: str, backoff_seconds: float) -> None:
    if failed_retry_after is not None and backoff_seconds > 0:
        failed_retry_after[object_key] = monotonic() + backoff_seconds


def backfill_imported_assets(
    db: Session,
    *,
    should_stop: Callable[[], bool] | None = None,
    failed_retry_after: dict[str, float] | None = None,
    failure_backoff_seconds: float = _DEFAULT_IMPORT_FAILURE_BACKOFF_SECONDS,
) -> int:
    """Register images from completed PDF/Word imports made before gallery sync."""
    storage = db.query(StorageConfig).first()
    now = monotonic()
    if failed_retry_after is not None:
        for object_key, retry_at in list(failed_retry_after.items()):
            if retry_at <= now:
                failed_retry_after.pop(object_key, None)
    active_backoffs = list(failed_retry_after or {})
    promoted = 0
    temporary_query = db.query(ImageLibraryAsset.id).filter(
        ImageLibraryAsset.deleted_at.is_(None),
        ImageLibraryAsset.object_key.startswith("local/direct-imports/")
        | ImageLibraryAsset.object_key.startswith(_OSS_IMPORT_PREFIX),
    )
    if active_backoffs:
        temporary_query = temporary_query.filter(~ImageLibraryAsset.object_key.in_(active_backoffs))
    temporary_asset_ids = [
        asset_id
        for (asset_id,) in temporary_query.order_by(
            ImageLibraryAsset.document_id.asc(), ImageLibraryAsset.id.asc()
        ).limit(100).all()
    ]
    for asset_id in temporary_asset_ids:
        if should_stop is not None and should_stop():
            return promoted
        asset = db.get(ImageLibraryAsset, asset_id)
        if asset is None or asset.deleted_at is not None or not _is_temporary_import_key(asset.object_key):
            continue
        old_key = asset.object_key
        if _is_backed_off(failed_retry_after, old_key, monotonic()):
            continue
        document = db.get(Document, asset.document_id) if asset.document_id else None
        try:
            outcome = _promote_temporary_library_asset_status(db, asset, document, storage)
            if outcome == "promoted":
                db.commit()
                promoted += 1
                if failed_retry_after is not None:
                    failed_retry_after.pop(old_key, None)
                storage = db.query(StorageConfig).first()
            else:
                if outcome == "failed":
                    _record_backoff(failed_retry_after, old_key, failure_backoff_seconds)
                if not db.new and not db.dirty and not db.deleted:
                    db.rollback()
                    storage = db.query(StorageConfig).first()
        except Exception:
            db.rollback()
            _record_backoff(failed_retry_after, old_key, failure_backoff_seconds)
            storage = db.query(StorageConfig).first()

    if should_stop is not None and should_stop():
        return promoted

    pending_import_query = (
        db.query(DocumentImportAsset.id, DocumentImport.document_id, DocumentImportAsset.object_key)
        .join(DocumentImport, DocumentImport.id == DocumentImportAsset.import_id)
        .join(Document, Document.id == DocumentImport.document_id)
        .outerjoin(ImageLibraryAsset, ImageLibraryAsset.object_key == DocumentImportAsset.object_key)
        .filter(
            DocumentImport.status == DocumentImportStatus.COMPLETED,
            DocumentImportAsset.id.is_not(None),
            ImageLibraryAsset.id.is_(None),
        )
        .order_by(DocumentImport.document_id.asc(), DocumentImportAsset.id.asc())
    )
    if active_backoffs:
        pending_import_query = pending_import_query.filter(~DocumentImportAsset.object_key.in_(active_backoffs))
    pending_import_rows = pending_import_query.limit(100).all()
    # Promotions are committed per item so an interrupted startup or single OSS
    # failure never rolls back earlier durable copies.
    created = 0
    cached_doc_id: int | None = None
    cached_doc_html = ""
    cached_oss_keys: set[str] | None = None

    for import_asset_id, doc_id, object_key in pending_import_rows:
        if should_stop is not None and should_stop():
            return created + promoted
        if _is_backed_off(failed_retry_after, object_key, monotonic()):
            continue
        is_local = local_uploads.is_local_key(object_key)
        if not is_local and storage is None:
            continue

        if cached_doc_id != doc_id:
            cached_doc_id = doc_id
            cached_doc_html = db.query(Document.current_html).filter(Document.id == doc_id).scalar() or ""
            cached_oss_keys = None

        # A completed Word import may retain parser-only crop/source assets;
        # only promote images that survived into the article HTML.
        if is_local:
            if f"/api/documents/import-assets/{import_asset_id}" not in cached_doc_html:
                continue
        else:
            assert storage is not None
            if cached_oss_keys is None:
                cached_oss_keys = _extract_oss_image_keys(cached_doc_html, storage)
            if object_key not in cached_oss_keys:
                continue

        asset = db.get(DocumentImportAsset, import_asset_id)
        document = db.get(Document, doc_id)
        if asset is None or document is None:
            continue

        width = height = 0
        if is_local:
            try:
                image = local_uploads.validate_image(local_uploads.local_path(asset.object_key), asset.content_type)
                width, height = image.width, image.height
            except (local_uploads.LocalUploadError, OSError):
                _record_backoff(failed_retry_after, object_key, failure_backoff_seconds)
                continue
            stored = StoredDocumentImage(
                url=f"/api/documents/import-assets/{asset.id}",
                object_key=asset.object_key,
                storage_mode="local",
            )
        else:
            assert storage is not None
            try:
                stored = StoredDocumentImage(
                    url=oss_client.sign_read_url(storage, asset.object_key, oss_client.IMAGE_URL_EXPIRE_SECONDS),
                    object_key=asset.object_key,
                    storage_mode="oss",
                )
            except Exception:
                _record_backoff(failed_retry_after, object_key, failure_backoff_seconds)
                continue

        try:
            library_asset = create_library_asset(
                db,
                owner_id=document.owner_id,
                document_id=document.id,
                name=asset.filename or "图片",
                source=ImageLibrarySource.UPLOAD,
                stored=stored,
                content_type=asset.content_type,
                size=asset.size,
                width=width,
                height=height,
            )
            # Finish newly registered imports in this pass as well. Failed copies
            # keep their temporary key and remain eligible for the next cycle.
            outcome = _promote_temporary_library_asset_status(
                db,
                library_asset,
                document,
                storage,
                import_asset=asset,
            )
            if outcome == "promoted":
                cached_doc_html = document.current_html or ""
                if cached_oss_keys is not None:
                    cached_oss_keys.discard(object_key)
                if failed_retry_after is not None:
                    failed_retry_after.pop(object_key, None)
            elif outcome == "failed":
                _record_backoff(failed_retry_after, object_key, failure_backoff_seconds)
            db.commit()
            created += 1
            storage = db.query(StorageConfig).first()
        except Exception:
            db.rollback()
            _record_backoff(failed_retry_after, object_key, failure_backoff_seconds)
            storage = db.query(StorageConfig).first()
            cached_doc_id = None
            cached_oss_keys = None
    return created + promoted
