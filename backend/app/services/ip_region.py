"""Best-effort, cached IP geolocation lookup invoked only on explicit admin demand."""
from __future__ import annotations

import asyncio
import ipaddress
import threading
import time
from typing import Iterable

import httpx

_CACHE_TTL_SECONDS = 24 * 3600
_CACHE_MAX_ENTRIES = 2048
_LOOKUP_TIMEOUT_SECONDS = 3.0
_MAX_BATCH_SIZE = 30

_cache_lock = threading.Lock()
_region_cache: dict[str, tuple[float, str]] = {}


def normalize_ip(raw_ip: str) -> str:
    value = (raw_ip or "").strip()
    if not value:
        return ""
    try:
        parsed = ipaddress.ip_address(value)
    except ValueError:
        return ""
    if isinstance(parsed, ipaddress.IPv6Address) and parsed.ipv4_mapped:
        return str(parsed.ipv4_mapped)
    return str(parsed)


def local_ip_region_label(raw_ip: str) -> str:
    """Return an immediate offline label for non-global addresses, else empty string."""
    normalized = normalize_ip(raw_ip)
    if not normalized:
        return ""
    parsed = ipaddress.ip_address(normalized)
    if parsed.is_loopback:
        return "本机回环"
    if parsed.is_private:
        return "内网地址"
    if parsed.is_link_local:
        return "链路本地"
    if parsed.is_reserved or parsed.is_multicast or parsed.is_unspecified:
        return "保留地址"
    if not parsed.is_global:
        return "非公网地址"
    return ""


def get_cached_ip_region(raw_ip: str) -> str:
    """Return a local label or warm cached region without touching the network."""
    local_label = local_ip_region_label(raw_ip)
    if local_label:
        return local_label
    normalized = normalize_ip(raw_ip)
    if not normalized:
        return ""
    now = time.monotonic()
    with _cache_lock:
        entry = _region_cache.get(normalized)
        if entry is not None and entry[0] > now:
            return entry[1]
        if entry is not None:
            _region_cache.pop(normalized, None)
    return ""


def cache_ip_region(raw_ip: str, region: str) -> None:
    normalized = normalize_ip(raw_ip)
    cleaned = (region or "").strip()[:128]
    if not normalized or not cleaned:
        return
    now = time.monotonic()
    with _cache_lock:
        if len(_region_cache) >= _CACHE_MAX_ENTRIES:
            oldest_key = min(_region_cache.items(), key=lambda item: item[1][0])[0]
            _region_cache.pop(oldest_key, None)
        _region_cache[normalized] = (now + _CACHE_TTL_SECONDS, cleaned)


def is_public_ip(raw_ip: str) -> bool:
    normalized = normalize_ip(raw_ip)
    if not normalized:
        return False
    return ipaddress.ip_address(normalized).is_global


def _clean_parts(parts: Iterable[str]) -> str:
    deduped: list[str] = []
    for part in parts:
        text = str(part or "").strip()
        if not text or text in deduped:
            continue
        deduped.append(text)
    return " ".join(deduped)[:128]


async def _lookup_pconline(client: httpx.AsyncClient, ip: str) -> str:
    resp = await client.get(
        "https://whois.pconline.com.cn/ipJson.jsp",
        params={"ip": ip, "json": "true"},
    )
    if resp.status_code != 200:
        return ""
    data = resp.json()
    if not isinstance(data, dict):
        return ""
    addr = str(data.get("addr") or "").strip()
    pro = str(data.get("pro") or "").strip()
    city = str(data.get("city") or "").strip()
    region = str(data.get("region") or "").strip()
    label = _clean_parts([pro, city, region])
    if label:
        # Append ISP suffix if addr contains it (e.g. "广东省广州市 电信").
        if " " in addr:
            isp = addr.rsplit(" ", 1)[-1].strip()
            if isp and isp not in label and len(isp) <= 24:
                return _clean_parts([label, isp])
        return label
    return addr[:128]


async def _lookup_ip_api(client: httpx.AsyncClient, ip: str) -> str:
    # Only pass validated canonical IP addresses as path segments (no user-controlled URLs).
    resp = await client.get(
        f"http://ip-api.com/json/{ip}",
        params={"lang": "zh-CN", "fields": "status,country,regionName,city,isp"},
    )
    if resp.status_code != 200:
        return ""
    data = resp.json()
    if not isinstance(data, dict) or data.get("status") != "success":
        return ""
    return _clean_parts([
        str(data.get("country") or ""),
        str(data.get("regionName") or ""),
        str(data.get("city") or ""),
    ])


async def lookup_single_ip_region(client: httpx.AsyncClient, raw_ip: str) -> str:
    cached = get_cached_ip_region(raw_ip)
    if cached:
        return cached
    normalized = normalize_ip(raw_ip)
    if not normalized or not is_public_ip(normalized):
        return local_ip_region_label(normalized)
    for provider in (_lookup_pconline, _lookup_ip_api):
        try:
            label = await provider(client, normalized)
            if label:
                cache_ip_region(normalized, label)
                return label
        except Exception:
            continue
    return ""


async def resolve_ip_regions_batch(raw_ips: Iterable[str], *, limit: int = _MAX_BATCH_SIZE) -> dict[str, str]:
    """Resolve up to ``limit`` unique IPs concurrently with tight timeouts."""
    unique_ips: list[str] = []
    seen: set[str] = set()
    for item in raw_ips:
        normalized = normalize_ip(item)
        if not normalized or normalized in seen:
            continue
        seen.add(normalized)
        unique_ips.append(normalized)
        if len(unique_ips) >= max(1, min(limit, _MAX_BATCH_SIZE)):
            break

    results: dict[str, str] = {}
    to_fetch: list[str] = []
    for ip in unique_ips:
        cached = get_cached_ip_region(ip)
        if cached:
            results[ip] = cached
        elif is_public_ip(ip):
            to_fetch.append(ip)

    if not to_fetch:
        return results

    semaphore = asyncio.Semaphore(5)
    timeout = httpx.Timeout(_LOOKUP_TIMEOUT_SECONDS, connect=2.0)
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client:
        async def _run(target_ip: str) -> tuple[str, str]:
            async with semaphore:
                return target_ip, await lookup_single_ip_region(client, target_ip)

        pairs = await asyncio.gather(*(_run(ip) for ip in to_fetch), return_exceptions=True)
        for pair in pairs:
            if isinstance(pair, tuple) and pair[1]:
                results[pair[0]] = pair[1]
    return results
