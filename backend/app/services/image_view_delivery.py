"""Transport for the Agent's on-demand image viewing tools."""
from __future__ import annotations

import asyncio
import base64
import io
import re
import warnings
from urllib.parse import urlsplit

import httpx
from langchain_core.messages import BaseMessage
from PIL import Image, ImageOps

from app.models.ai_model import ImageDeliveryMode
from app.models.ai_provider import ProviderType
from app.models.storage_config import StorageConfig
from app.services import local_uploads, oss_client
from app.services.chat_images import ChatImageError, SUPPORTED_CHAT_IMAGE_TYPES, model_image_bytes
from app.services.document_image_transform import read_document_image_dimensions
from app.services.external_fetch import MAX_IMAGE_BYTES
from app.services.retry_policy import error_chain, error_status

_SIGNATURE_SECONDS = 10 * 60
_IMAGE_HEADER_BYTES = 64 * 1024
_INLINE_THRESHOLD_BYTES = 512 * 1024
_INLINE_MAX_EDGE = 1600
_STORAGE_ERRORS = (oss_client.OSSNotConfiguredError, oss_client.ObjectStorageError, ValueError, OSError)
_OFFICIAL_HOSTS = {
    ProviderType.OPENAI_COMPATIBLE.value: "api.openai.com",
    ProviderType.OPENAI_RESPONSES.value: "api.openai.com",
    ProviderType.ANTHROPIC.value: "api.anthropic.com",
    ProviderType.GEMINI_NATIVE.value: "generativelanguage.googleapis.com",
}
_URL_ERROR = re.compile(
    r"image[_ .-]*(url|download|fetch)|"
    r"(?:download|fetch|retrieve|load|access)[^\n]{0,80}image|"
    r"image[^\n]{0,80}(?:download|fetch|retrieve|access|https?:)|"
    r"file[_ .-]*(uri|url)|(?:download|fetch|retrieve)[^\n]{0,80}(?:content|file|https?:)"
)
_POLICY_ERROR = re.compile(r"unsafe|safety|moderat|content[_ -]policy")


def _https_host(url: str) -> str:
    try:
        parsed = urlsplit(url)
        if parsed.scheme == "https" and parsed.username is None and parsed.password is None:
            return (parsed.hostname or "").rstrip(".").lower()
    except ValueError:
        pass
    return ""


def _can_send_url(provider_type: str, base_url: str, extra_hosts: str, mode: ImageDeliveryMode) -> bool:
    official = _OFFICIAL_HOSTS.get(provider_type)
    host = _https_host(base_url)
    if not official or not host or mode == "base64":
        return False
    if mode == "url":
        return True
    configured = {item.strip().lower().rstrip(".") for item in extra_hosts.split(",")}
    return host == official or host in configured


async def _image_header(url: str) -> tuple[str, int, int] | None:
    try:
        async with asyncio.timeout(5), httpx.AsyncClient(trust_env=False, follow_redirects=False) as client:
            async with client.stream("GET", url, headers={
                "Range": f"bytes=0-{_IMAGE_HEADER_BYTES - 1}", "Accept-Encoding": "identity",
            }) as response:
                if response.status_code == 206:
                    match = re.fullmatch(r"bytes 0-\d+/(\d+)", response.headers.get("content-range", ""))
                    size = int(match[1]) if match else 0
                elif response.status_code == 200:
                    size = int(response.headers.get("content-length", "0"))
                else:
                    return None
                if not 0 < size <= MAX_IMAGE_BYTES:
                    return None
                data = bytearray()
                async for chunk in response.aiter_bytes(chunk_size=4096):
                    data.extend(chunk)
                    try:
                        info = local_uploads.inspect_image(bytes(data))
                    except local_uploads.LocalUploadError:
                        if len(data) >= _IMAGE_HEADER_BYTES:
                            return None
                    else:
                        return info.content_type, info.width, info.height
    except (httpx.HTTPError, TimeoutError, ValueError):
        pass
    return None


def _inline_image(data: bytes, content_type: str) -> tuple[bytes, str]:
    if len(data) <= _INLINE_THRESHOLD_BYTES:
        data, content_type = model_image_bytes(data, content_type)
        if len(data) <= _INLINE_THRESHOLD_BYTES:
            return data, content_type
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(data)) as original:
                if original.width * original.height > local_uploads.MAX_IMAGE_PIXELS:
                    raise ChatImageError("图片超过 4000 万像素限制")
                image = ImageOps.exif_transpose(original)
                image.thumbnail((_INLINE_MAX_EDGE, _INLINE_MAX_EDGE))
                output = io.BytesIO()
                has_alpha = "A" in image.getbands() or "transparency" in image.info
                image.convert("RGBA" if has_alpha else "RGB").save(
                    output, format="WEBP", quality=78
                )
                optimized = output.getvalue()
    except (OSError, ValueError, Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
        if content_type in SUPPORTED_CHAT_IMAGE_TYPES:
            return data, content_type
        raise ChatImageError("无法转换图片以供模型查看") from exc
    if content_type in SUPPORTED_CHAT_IMAGE_TYPES and len(data) <= len(optimized):
        return data, content_type
    return optimized, "image/webp"


class ImageViewDelivery:
    def __init__(
        self, provider_type: str, base_url: str, extra_hosts: str, model_name: str = "",
        *, mode: ImageDeliveryMode = "auto",
    ):
        self.anthropic = provider_type == ProviderType.ANTHROPIC.value
        self.gemini = provider_type == ProviderType.GEMINI_NATIVE.value
        self.use_urls = _can_send_url(provider_type, base_url, extra_hosts, mode)
        if self.gemini and model_name.lower().removeprefix("models/").startswith("gemini-2.0"):
            self.use_urls = False
        self.sources: dict[str, tuple[StorageConfig, str]] = {}
        self.replacements: dict[str, dict] = {}

    async def signed_image(
        self,
        storage: StorageConfig,
        key: str,
        *,
        known: tuple[str, int, int] | None = None,
    ) -> tuple[str, str, int, int] | None:
        if not self.use_urls:
            return None
        try:
            url = await asyncio.to_thread(oss_client.sign_read_url, storage, key, _SIGNATURE_SECONDS)
        except _STORAGE_ERRORS:
            return None
        if not _https_host(url):
            return None
        info = known or await _image_header(url)
        if info is None:
            return None
        content_type, width, height = info
        if (content_type not in SUPPORTED_CHAT_IMAGE_TYPES
                or (self.gemini and content_type == "image/gif")
                or not 0 < width * height <= local_uploads.MAX_IMAGE_PIXELS):
            return None
        self.sources[url] = (storage, key)
        return url, content_type, width, height

    def block(self, data: bytes = b"", content_type: str = "", *, url: str = "") -> dict:
        if url:
            if self.anthropic:
                return {"type": "image", "source": {"type": "url", "url": url}}
            if self.gemini:
                return {"type": "image_url", "image_url": {"url": url, "mime_type": content_type}}
            return {"type": "image_url", "image_url": {"url": url}}
        encoded = base64.b64encode(data).decode("ascii")
        if self.anthropic:
            return {"type": "image", "source": {"type": "base64", "media_type": content_type, "data": encoded}}
        return {"type": "image_url", "image_url": {"url": f"data:{content_type};base64,{encoded}"}}

    @staticmethod
    def _block_url(block: dict) -> str:
        if block.get("type") == "image":
            source = block.get("source") or {}
            return source.get("url", "") if source.get("type") == "url" else ""
        if block.get("type") == "image_url":
            url = (block.get("image_url") or {}).get("url", "")
            return url if url.startswith("https://") else ""
        return ""

    @staticmethod
    async def inline(data: bytes, content_type: str) -> tuple[bytes, str]:
        return await asyncio.to_thread(_inline_image, data, content_type)

    def replace_urls(self, messages: list[BaseMessage]) -> list[BaseMessage]:
        if not self.replacements:
            return messages
        return [
            message.model_copy(update={"content": [
                self.replacements.get(self._block_url(block), block) if isinstance(block, dict) else block
                for block in message.content
            ]})
            if message.additional_kwargs.get("ephemeral_tool_images") and isinstance(message.content, list)
            else message
            for message in messages
        ]

    def release(self) -> None:
        self.sources.clear()
        self.replacements.clear()

    async def recover(
        self, messages: list[BaseMessage], error: Exception,
    ) -> list[BaseMessage] | None:
        if not self.use_urls or not self.sources or error_status(error) not in {None, 400, 403, 404, 415, 422, 502}:
            return None
        error_details = []
        for item in error_chain(error):
            error_details.extend((str(item), str(getattr(item, "body", ""))))
            response = getattr(item, "response", None)
            if isinstance(response, httpx.Response):
                try:
                    error_details.append(response.text[:4096])
                except httpx.ResponseNotRead:
                    pass
        text = " ".join(error_details).lower()
        if _POLICY_ERROR.search(text) or not _URL_ERROR.search(text):
            return None
        urls = {
            url for message in messages
            if message.additional_kwargs.get("ephemeral_tool_images") and isinstance(message.content, list)
            for block in message.content if isinstance(block, dict)
            if (url := self._block_url(block)) in self.sources
        }
        if not urls:
            return None
        self.use_urls = False

        def inline_source(url: str) -> dict:
            storage, key = self.sources[url]
            data = oss_client.get_object_bytes(storage, key)
            if len(data) > MAX_IMAGE_BYTES:
                raise ChatImageError("图片超过 10MB 限制")
            content_type, _, _ = read_document_image_dimensions(data)
            data, content_type = _inline_image(data, content_type)
            return self.block(data, content_type)

        ordered_urls = list(urls)
        try:
            blocks = await asyncio.gather(*(asyncio.to_thread(inline_source, url) for url in ordered_urls))
        except _STORAGE_ERRORS:
            return None
        self.replacements.update(zip(ordered_urls, blocks))
        return self.replace_urls(messages)
