from __future__ import annotations

import asyncio
import io
import random
from unittest.mock import patch

import httpx
from PIL import Image

from app.services.ai_client.gemini_native import messages_to_gemini
from app.services.image_generation import materialize_source_image
from app.services.image_view_delivery import ImageViewDelivery, _image_header


def test_image_header_reads_dimensions_from_bounded_range():
    url = "https://bucket.oss.example/image.webp?signature=short-lived"
    buffer = io.BytesIO()
    Image.new("RGB", (640, 360)).save(buffer, "WEBP")
    actual_client = httpx.AsyncClient

    def serve(request):
        assert str(request.url) == url
        assert request.headers["Range"] == "bytes=0-65535"
        return httpx.Response(206, headers={"Content-Range": "bytes 0-65535/80000"}, content=buffer.getvalue().ljust(65536, b"\0"))

    def client(**kwargs):
        return actual_client(transport=httpx.MockTransport(serve), **kwargs)

    with patch("app.services.image_view_delivery.httpx.AsyncClient", side_effect=client):
        assert asyncio.run(_image_header(url)) == ("image/webp", 640, 360)


def test_large_local_image_is_resized_before_inline_transfer(tmp_path):
    width, height = 2200, 1200
    pixels = random.Random(21).randbytes(width * height * 3)
    image = Image.frombytes("RGB", (width, height), pixels)
    buffer = io.BytesIO()
    image.save(buffer, "PNG")
    original = buffer.getvalue()
    path = tmp_path / "image.png"
    path.write_bytes(original)

    async def view():
        with patch("app.services.local_uploads.local_path", return_value=path):
            data, mime_type = await materialize_source_image("/api/documents/local-images/image.png")
        return await delivery.inline(data, mime_type)

    delivery = ImageViewDelivery("openai_compatible", "https://api.openai.com/v1", "")
    data, mime_type = asyncio.run(view())
    assert mime_type == "image/webp"
    assert len(data) < len(original) // 4
    with Image.open(io.BytesIO(data)) as optimized:
        assert optimized.size == (1600, 873)
    assert delivery.block(data, mime_type)["image_url"]["url"].startswith("data:image/webp;base64,")


def test_url_capability_uses_provider_endpoint_and_native_wire_format():
    url = "https://bucket.oss.example/image.png?signature=short-lived"
    assert not ImageViewDelivery("openai_compatible", "https://gateway.example/v1", "").use_urls
    assert ImageViewDelivery("openai_compatible", "https://gateway.example/v1", "gateway.example").use_urls

    claude = ImageViewDelivery("anthropic", "https://api.anthropic.com", "")
    assert claude.use_urls
    assert claude.block(url=url) == {"type": "image", "source": {"type": "url", "url": url}}

    gemini = ImageViewDelivery("gemini_native", "https://generativelanguage.googleapis.com/v1beta", "", "gemini-2.5-pro")
    assert gemini.use_urls
    _, contents = messages_to_gemini([{"role": "user", "content": [gemini.block(content_type="image/png", url=url)]}])
    assert contents == [{"role": "user", "parts": [{"fileData": {"fileUri": url, "mimeType": "image/png"}}]}]
    assert not ImageViewDelivery("gemini_native", "https://generativelanguage.googleapis.com", "", "gemini-2.0-flash").use_urls


def test_model_delivery_override_takes_precedence_over_provider_defaults():
    gateway = "https://gateway.example/v1"
    assert ImageViewDelivery("openai_responses", gateway, "", mode="url").use_urls
    assert not ImageViewDelivery("anthropic", gateway, "gateway.example", mode="base64").use_urls
    assert not ImageViewDelivery("openai_compatible", "http://localhost/v1", "", mode="url").use_urls
