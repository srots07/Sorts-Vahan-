#!/usr/bin/env python3
"""
SEO, Sitemap, and Indexing Audit Script (seo_audit.py)

Usage:
    python seo_audit.py [BASE_URL] [--output seo_report.md] [--workers 16] [--skip-js]

Defaults to https://sorts-vahan.vercel.app (or SEO_AUDIT_URL env var).
"""

from __future__ import annotations

import argparse
import base64
import concurrent.futures
import difflib
import json
import os
import re
import sys
import threading
import time
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from lxml import etree
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

GOOGLEBOT_UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
MAX_CRAWL_BYTES = 2 * 1024 * 1024  # 2 MB Googlebot limit
ISO8601_TZ_RE = re.compile(
    r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$"
)
GSC_INSPECT_ENDPOINT = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"
GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
GSC_DAILY_QUOTA = 2000

# Thread-local requests.Session for connection pooling
_thread_local = threading.local()


def get_session() -> requests.Session:
    if not hasattr(_thread_local, "session"):
        session = requests.Session()
        retry = Retry(
            total=2,
            backoff_factor=0.3,
            status_forcelist=(429, 502, 503, 504),
            allowed_methods=("GET", "HEAD"),
        )
        adapter = HTTPAdapter(pool_connections=32, pool_maxsize=32, max_retries=retry)
        session.mount("http://", adapter)
        session.mount("https://", adapter)
        session.headers.update({"User-Agent": GOOGLEBOT_UA})
        _thread_local.session = session
    return _thread_local.session


@dataclass
class CheckResult:
    category: str
    target: str
    status: str  # PASS, WARN, FAIL
    message: str


@dataclass
class PageAudit:
    url: str
    status_code: int | None = None
    redirect_chain: list[str] = field(default_factory=list)
    final_url: str = ""
    size_bytes: int = 0
    x_robots_tag: str = ""
    meta_robots: str = ""
    title: str = ""
    description: str = ""
    canonical: str = ""
    h1_count: int = 0
    h1_texts: list[str] = field(default_factory=list)
    missing_alt_imgs: list[str] = field(default_factory=list)
    empty_alt_imgs: list[str] = field(default_factory=list)
    asset_urls: set[str] = field(default_factory=set)
    error: str = ""


def normalize_url(url: str) -> str:
    parsed = urlparse(url.strip())
    path = parsed.path.rstrip("/") or "/"
    query = f"?{parsed.query}" if parsed.query else ""
    return f"{parsed.scheme.lower()}://{parsed.netloc.lower()}{path}{query}"


# ---------------------------------------------------------------------------
# 1. robots.txt Check
# ---------------------------------------------------------------------------
def audit_robots_txt(base_url: str) -> tuple[list[CheckResult], str]:
    results: list[CheckResult] = []
    robots_url = f"{base_url}/robots.txt"
    session = get_session()
    try:
        resp = session.get(robots_url, timeout=15, allow_redirects=True)
    except Exception as exc:
        results.append(CheckResult("robots.txt", robots_url, "FAIL", f"Request failed: {exc}"))
        return results, ""

    if resp.status_code == 200:
        results.append(CheckResult("robots.txt", robots_url, "PASS", "HTTP 200 OK"))
    else:
        results.append(
            CheckResult("robots.txt", robots_url, "FAIL", f"Expected HTTP 200, got {resp.status_code}")
        )
        return results, resp.text

    content = resp.text
    lines = [line.split("#", 1)[0].strip() for line in content.splitlines()]

    # Parse user-agent blocks
    current_agents: list[str] = []
    rules_by_agent: dict[str, list[tuple[str, str]]] = defaultdict(list)
    sitemaps: list[str] = []

    for line in lines:
        if not line or ":" not in line:
            continue
        directive, value = [part.strip() for part in line.split(":", 1)]
        d_lower = directive.lower()
        if d_lower == "user-agent":
            if current_agents and rules_by_agent[current_agents[-1]]:
                current_agents = [value.lower()]
            else:
                current_agents.append(value.lower())
        elif d_lower in ("allow", "disallow"):
            for agent in current_agents:
                rules_by_agent[agent].append((d_lower, value))
        elif d_lower == "sitemap":
            sitemaps.append(value)

    # Evaluate Googlebot (specific rules take precedence over *)
    googlebot_rules = rules_by_agent.get("googlebot") or rules_by_agent.get("*", [])
    root_blocked = any(d == "disallow" and v == "/" for d, v in googlebot_rules)
    root_allowed = any(d == "allow" and v == "/" for d, v in googlebot_rules)
    if root_blocked and not root_allowed:
        results.append(
            CheckResult("robots.txt", "Googlebot access", "FAIL", "Googlebot is blocked from '/' (Disallow: /)")
        )
    else:
        disallowed = [v for d, v in googlebot_rules if d == "disallow" and v]
        msg = "Googlebot is allowed"
        if disallowed:
            msg += f" (disallowed paths: {', '.join(disallowed)})"
        results.append(CheckResult("robots.txt", "Googlebot access", "PASS", msg))

    expected_sitemap = f"{base_url}/sitemap.xml"
    if any(normalize_url(s) == normalize_url(expected_sitemap) for s in sitemaps):
        results.append(
            CheckResult("robots.txt", "Sitemap directive", "PASS", f"Points to {expected_sitemap}")
        )
    elif sitemaps:
        results.append(
            CheckResult(
                "robots.txt",
                "Sitemap directive",
                "WARN",
                f"Sitemap directive(s) {sitemaps} do not match expected {expected_sitemap}",
            )
        )
    else:
        results.append(
            CheckResult("robots.txt", "Sitemap directive", "FAIL", "No Sitemap: directive found in robots.txt")
        )

    return results, content


# ---------------------------------------------------------------------------
# 2. Sitemap Check
# ---------------------------------------------------------------------------
def audit_sitemaps(base_url: str) -> tuple[list[CheckResult], list[str], dict[str, Any]]:
    results: list[CheckResult] = []
    root_sitemap = f"{base_url}/sitemap.xml"
    visited_sitemaps: set[str] = set()
    all_urls: list[str] = []
    invalid_lastmods: list[tuple[str, str]] = []
    session = get_session()

    def fetch_sitemap(sitemap_url: str) -> None:
        if sitemap_url in visited_sitemaps:
            return
        visited_sitemaps.add(sitemap_url)

        try:
            resp = session.get(sitemap_url, timeout=30)
        except Exception as exc:
            results.append(CheckResult("Sitemap", sitemap_url, "FAIL", f"Fetch failed: {exc}"))
            return

        if resp.status_code != 200:
            results.append(
                CheckResult("Sitemap", sitemap_url, "FAIL", f"Expected HTTP 200, got {resp.status_code}")
            )
            return

        try:
            parser = etree.XMLParser(resolve_entities=False, no_network=True)
            root = etree.fromstring(resp.content, parser=parser)
        except etree.XMLSyntaxError as exc:
            results.append(CheckResult("Sitemap", sitemap_url, "FAIL", f"Invalid XML syntax: {exc}"))
            return

        results.append(CheckResult("Sitemap", sitemap_url, "PASS", f"HTTP 200 & valid XML ({len(resp.content):,} bytes)"))

        tag_local = etree.QName(root).localname
        if tag_local == "sitemapindex":
            nested_locs = root.xpath("./*[local-name()='sitemap']/*[local-name()='loc']/text()")
            for loc in nested_locs:
                fetch_sitemap(loc.strip())
        elif tag_local == "urlset":
            for url_el in root.xpath("./*[local-name()='url']"):
                loc_texts = url_el.xpath("./*[local-name()='loc']/text()")
                if not loc_texts:
                    continue
                loc = loc_texts[0].strip()
                all_urls.append(loc)

                lastmod_texts = url_el.xpath("./*[local-name()='lastmod']/text()")
                if lastmod_texts:
                    lm = lastmod_texts[0].strip()
                    if not ISO8601_TZ_RE.match(lm):
                        invalid_lastmods.append((loc, lm))
                    else:
                        try:
                            datetime.fromisoformat(lm.replace("Z", "+00:00"))
                        except ValueError:
                            invalid_lastmods.append((loc, lm))
        else:
            results.append(
                CheckResult("Sitemap", sitemap_url, "FAIL", f"Unexpected root XML element: <{tag_local}>")
            )

    fetch_sitemap(root_sitemap)

    # Count & duplicates
    total_count = len(all_urls)
    if total_count == 0:
        results.append(CheckResult("Sitemap", "URL count", "FAIL", "0 URLs found in sitemap"))
    else:
        results.append(CheckResult("Sitemap", "URL count", "PASS", f"{total_count} total URLs found"))

    counts = Counter(all_urls)
    duplicates = {u: c for u, c in counts.items() if c > 1}
    if duplicates:
        results.append(
            CheckResult(
                "Sitemap",
                "Duplicate URLs",
                "FAIL",
                f"{len(duplicates)} duplicate URL(s) found: {', '.join(list(duplicates.keys())[:5])}",
            )
        )
    else:
        results.append(CheckResult("Sitemap", "Duplicate URLs", "PASS", "No duplicate URLs"))

    if invalid_lastmods:
        sample = "; ".join(f"{u} -> {lm}" for u, lm in invalid_lastmods[:5])
        results.append(
            CheckResult(
                "Sitemap",
                "<lastmod> ISO 8601",
                "WARN",
                f"{len(invalid_lastmods)} URL(s) have <lastmod> without full ISO 8601 + timezone: {sample}",
            )
        )
    else:
        results.append(
            CheckResult("Sitemap", "<lastmod> ISO 8601", "PASS", "All present <lastmod> dates are valid ISO 8601 with timezone")
        )

    meta = {
        "sitemaps_checked": list(visited_sitemaps),
        "total_urls": total_count,
        "unique_urls": len(counts),
        "duplicates": duplicates,
        "invalid_lastmods": invalid_lastmods,
    }
    return results, list(dict.fromkeys(all_urls)), meta


# ---------------------------------------------------------------------------
# 3. Live Page Checks
# ---------------------------------------------------------------------------
def audit_single_page(url: str) -> PageAudit:
    audit = PageAudit(url=url)
    session = get_session()
    current_url = url
    max_hops = 10

    try:
        resp = None
        for _ in range(max_hops):
            resp = session.get(current_url, timeout=20, allow_redirects=False)
            if resp.status_code in (301, 302, 303, 307, 308) and "Location" in resp.headers:
                next_url = urljoin(current_url, resp.headers["Location"])
                audit.redirect_chain.append(f"{resp.status_code} -> {next_url}")
                current_url = next_url
            else:
                break

        if resp is None:
            audit.error = "No response received"
            return audit

        audit.status_code = resp.status_code
        audit.final_url = current_url
        audit.size_bytes = len(resp.content)
        audit.x_robots_tag = resp.headers.get("X-Robots-Tag", "")

        if resp.status_code != 200 or audit.redirect_chain:
            if resp.status_code != 200:
                return audit

        content_type = resp.headers.get("Content-Type", "").lower()
        if "text/html" not in content_type:
            return audit

        soup = BeautifulSoup(resp.text, "lxml")

        # Meta robots / googlebot
        robot_contents: list[str] = []
        for meta in soup.find_all("meta", attrs={"name": re.compile(r"^(robots|googlebot)$", re.I)}):
            content = meta.get("content")
            if content:
                robot_contents.append(str(content))
        audit.meta_robots = ", ".join(robot_contents)

        # Title
        if soup.title and soup.title.string:
            audit.title = soup.title.string.strip()

        # Meta description
        desc_tag = soup.find("meta", attrs={"name": re.compile(r"^description$", re.I)})
        if desc_tag and desc_tag.get("content"):
            audit.description = str(desc_tag["content"]).strip()

        # Canonical
        canon_tag = soup.find("link", attrs={"rel": lambda v: v and "canonical" in [x.lower() for x in (v if isinstance(v, list) else [v])]})
        if canon_tag and canon_tag.get("href"):
            audit.canonical = str(canon_tag["href"]).strip()

        # H1
        h1_tags = soup.find_all("h1")
        audit.h1_count = len(h1_tags)
        audit.h1_texts = [h.get_text(" ", strip=True) for h in h1_tags]

        # Images alt
        for img in soup.find_all("img"):
            src = str(img.get("src") or img.get("data-src") or "<inline-img>").strip()
            if not img.has_attr("alt"):
                audit.missing_alt_imgs.append(src)
            elif str(img.get("alt", "")).strip() == "":
                audit.empty_alt_imgs.append(src)

        # Collect CSS/JS assets for 2MB size check
        for link in soup.find_all("link", attrs={"rel": lambda v: v and "stylesheet" in [x.lower() for x in (v if isinstance(v, list) else [v])]}):
            href = link.get("href")
            if href:
                audit.asset_urls.add(urljoin(current_url, str(href)))
        for script in soup.find_all("script", attrs={"src": True}):
            src = script.get("src")
            if src:
                audit.asset_urls.add(urljoin(current_url, str(src)))

    except Exception as exc:
        audit.error = str(exc)

    return audit


def check_asset_size(asset_url: str) -> tuple[str, int | None, str]:
    session = get_session()
    try:
        resp = session.head(asset_url, timeout=15, allow_redirects=True)
        cl = resp.headers.get("Content-Length")
        if cl and cl.isdigit():
            return asset_url, int(cl), ""
        resp = session.get(asset_url, timeout=15, allow_redirects=True)
        return asset_url, len(resp.content), ""
    except Exception as exc:
        return asset_url, None, str(exc)


def audit_pages(urls: list[str], workers: int) -> tuple[list[CheckResult], list[PageAudit], dict[str, Any]]:
    results: list[CheckResult] = []
    audits: list[PageAudit] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        audits = list(pool.map(audit_single_page, urls))

    # Deduplicate and check CSS/JS asset sizes
    all_assets: set[str] = set()
    for a in audits:
        all_assets.update(a.asset_urls)

    oversized_assets: list[tuple[str, int]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        for asset_url, size, err in pool.map(check_asset_size, sorted(all_assets)):
            if size is not None and size > MAX_CRAWL_BYTES:
                oversized_assets.append((asset_url, size))

    # Aggregate page-level issues
    title_map: dict[str, list[str]] = defaultdict(list)
    desc_map: dict[str, list[str]] = defaultdict(list)

    status_failures: list[str] = []
    redirect_warns: list[str] = []
    oversized_html: list[str] = []
    noindex_pages: list[str] = []
    nofollow_pages: list[str] = []
    missing_title: list[str] = []
    title_len_warns: list[str] = []
    missing_desc: list[str] = []
    desc_len_warns: list[str] = []
    canonical_issues: list[str] = []
    h1_issues: list[str] = []
    missing_alt_pages: dict[str, list[str]] = {}
    empty_alt_pages: dict[str, list[str]] = {}

    for a in audits:
        path = urlparse(a.url).path or "/"
        if a.error:
            status_failures.append(f"{path}: {a.error}")
            continue

        if a.redirect_chain:
            redirect_warns.append(f"{path}: {' -> '.join(a.redirect_chain)} (final {a.status_code})")

        if a.status_code != 200:
            status_failures.append(f"{path}: HTTP {a.status_code}")
            continue

        if a.size_bytes > MAX_CRAWL_BYTES:
            oversized_html.append(f"{path}: {a.size_bytes / (1024 * 1024):.2f} MB")

        combined_robots = f"{a.x_robots_tag} {a.meta_robots}".lower()
        if "noindex" in combined_robots:
            noindex_pages.append(f"{path} ({combined_robots.strip()})")
        if "nofollow" in combined_robots:
            nofollow_pages.append(f"{path} ({combined_robots.strip()})")

        if not a.title:
            missing_title.append(path)
        else:
            title_map[a.title].append(path)
            if not (30 <= len(a.title) <= 60):
                title_len_warns.append(f"{path} ({len(a.title)} chars): {a.title!r}")

        if not a.description:
            missing_desc.append(path)
        else:
            desc_map[a.description].append(path)
            if not (120 <= len(a.description) <= 160):
                desc_len_warns.append(f"{path} ({len(a.description)} chars)")

        if not a.canonical:
            canonical_issues.append(f"{path}: missing canonical")
        elif not re.match(r"^https?://", a.canonical, re.I):
            canonical_issues.append(f"{path}: relative canonical {a.canonical!r}")
        elif normalize_url(a.canonical) != normalize_url(a.url):
            canonical_issues.append(f"{path}: canonical {a.canonical!r} != {a.url!r}")

        if a.h1_count != 1:
            h1_issues.append(f"{path}: {a.h1_count} <h1> tag(s)")

        if a.missing_alt_imgs:
            missing_alt_pages[path] = a.missing_alt_imgs
        if a.empty_alt_imgs:
            empty_alt_pages[path] = a.empty_alt_imgs

    dup_titles = {t: p for t, p in title_map.items() if len(p) > 1}
    dup_descs = {d: p for d, p in desc_map.items() if len(p) > 1}

    # Record summary CheckResults
    results.append(
        CheckResult(
            "Live Pages",
            "HTTP Status (200 OK)",
            "FAIL" if status_failures else "PASS",
            f"{len(status_failures)} non-200/error page(s)" if status_failures else f"All {len(audits)} pages returned HTTP 200",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Redirect Chains",
            "WARN" if redirect_warns else "PASS",
            f"{len(redirect_warns)} page(s) redirected" if redirect_warns else "No redirects in sitemap URLs",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "File Size (<= 2 MB)",
            "FAIL" if (oversized_html or oversized_assets) else "PASS",
            f"{len(oversized_html)} HTML and {len(oversized_assets)} CSS/JS asset(s) > 2 MB"
            if (oversized_html or oversized_assets)
            else f"All HTML pages and {len(all_assets)} unique CSS/JS assets <= 2 MB",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Robots (noindex / nofollow)",
            "FAIL" if (noindex_pages or nofollow_pages) else "PASS",
            f"{len(noindex_pages)} noindex, {len(nofollow_pages)} nofollow"
            if (noindex_pages or nofollow_pages)
            else "No noindex/nofollow directives on sitemap URLs",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Title Presence & Uniqueness",
            "FAIL" if (missing_title or dup_titles) else "PASS",
            f"{len(missing_title)} missing, {len(dup_titles)} duplicate title(s)"
            if (missing_title or dup_titles)
            else "All pages have unique <title> tags",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Title Length (30-60 chars)",
            "WARN" if title_len_warns else "PASS",
            f"{len(title_len_warns)} page(s) outside 30-60 chars" if title_len_warns else "All titles 30-60 chars",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Description Presence & Uniqueness",
            "FAIL" if (missing_desc or dup_descs) else "PASS",
            f"{len(missing_desc)} missing, {len(dup_descs)} duplicate description(s)"
            if (missing_desc or dup_descs)
            else "All pages have unique meta descriptions",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Description Length (120-160 chars)",
            "WARN" if desc_len_warns else "PASS",
            f"{len(desc_len_warns)} page(s) outside 120-160 chars"
            if desc_len_warns
            else "All descriptions 120-160 chars",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Canonical Tag",
            "FAIL" if canonical_issues else "PASS",
            f"{len(canonical_issues)} canonical issue(s)" if canonical_issues else "All canonicals valid & self-referencing",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Single <h1> Tag",
            "FAIL" if h1_issues else "PASS",
            f"{len(h1_issues)} page(s) without exactly one <h1>" if h1_issues else "All pages have exactly one <h1>",
        )
    )
    results.append(
        CheckResult(
            "Live Pages",
            "Image alt Attributes",
            "FAIL" if missing_alt_pages else ("WARN" if empty_alt_pages else "PASS"),
            f"{len(missing_alt_pages)} page(s) missing alt attr; {len(empty_alt_pages)} page(s) with empty alt=''"
            if (missing_alt_pages or empty_alt_pages)
            else "All <img> tags have non-empty alt text",
        )
    )

    details = {
        "status_failures": status_failures,
        "redirect_warns": redirect_warns,
        "oversized_html": oversized_html,
        "oversized_assets": oversized_assets,
        "total_assets_checked": len(all_assets),
        "noindex_pages": noindex_pages,
        "nofollow_pages": nofollow_pages,
        "missing_title": missing_title,
        "dup_titles": dup_titles,
        "title_len_warns": title_len_warns,
        "missing_desc": missing_desc,
        "dup_descs": dup_descs,
        "desc_len_warns": desc_len_warns,
        "canonical_issues": canonical_issues,
        "h1_issues": h1_issues,
        "missing_alt_pages": missing_alt_pages,
        "empty_alt_pages": empty_alt_pages,
    }
    return results, audits, details


# ---------------------------------------------------------------------------
# 4. Playwright JS Rendering Check
# ---------------------------------------------------------------------------
def extract_visible_text(html: str) -> str:
    soup = BeautifulSoup(html, "lxml")
    for tag in soup(["script", "style", "noscript", "svg"]):
        tag.decompose()
    text = soup.get_text(" ", strip=True)
    return re.sub(r"\s+", " ", text).strip()


def audit_js_rendering(base_url: str, sitemap_urls: list[str]) -> tuple[list[CheckResult], list[dict[str, Any]]]:
    results: list[CheckResult] = []
    js_reports: list[dict[str, Any]] = []

    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        results.append(CheckResult("JS Rendering", "Playwright", "WARN", f"Playwright unavailable: {exc}"))
        return results, js_reports

    # Pick homepage + 2 representative sample routes
    sample_urls = [f"{base_url}/"]
    candidates = [u for u in sitemap_urls if normalize_url(u) != normalize_url(base_url)]
    # Prefer one short category route and one deeper detail route if available
    short_routes = [u for u in candidates if urlparse(u).path.count("/") == 1]
    deep_routes = [u for u in candidates if urlparse(u).path.count("/") >= 2]
    if short_routes:
        sample_urls.append(short_routes[0])
    if deep_routes:
        sample_urls.append(deep_routes[0])
    while len(sample_urls) < 3 and candidates:
        next_u = candidates.pop(0)
        if next_u not in sample_urls:
            sample_urls.append(next_u)

    session = get_session()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(user_agent=GOOGLEBOT_UA)

        for url in sample_urls:
            raw_html = ""
            try:
                raw_resp = session.get(url, timeout=20)
                raw_html = raw_resp.text
            except Exception:
                pass
            raw_text = extract_visible_text(raw_html)

            page = context.new_page()
            console_errors: list[str] = []
            page_errors: list[str] = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            try:
                page.goto(url, wait_until="networkidle", timeout=30000)
                rendered_text = re.sub(r"\s+", " ", page.evaluate("() => document.body ? document.body.innerText : ''")).strip()
            except Exception as exc:
                results.append(CheckResult("JS Rendering", url, "FAIL", f"Playwright load failed: {exc}"))
                page.close()
                continue

            page.close()

            ratio = difflib.SequenceMatcher(None, raw_text[:8000], rendered_text[:8000]).ratio() if (raw_text or rendered_text) else 1.0
            raw_len = len(raw_text)
            rendered_len = len(rendered_text)

            js_reports.append(
                {
                    "url": url,
                    "raw_len": raw_len,
                    "rendered_len": rendered_len,
                    "similarity": ratio,
                    "console_errors": console_errors,
                    "page_errors": page_errors,
                }
            )

            path = urlparse(url).path or "/"
            if raw_len < 100 and rendered_len > 300:
                results.append(
                    CheckResult(
                        "JS Rendering",
                        f"SSR Hydration ({path})",
                        "FAIL",
                        f"Client-side only rendering suspected (raw text {raw_len} chars vs rendered {rendered_len} chars)",
                    )
                )
            elif ratio < 0.65:
                results.append(
                    CheckResult(
                        "JS Rendering",
                        f"SSR Hydration ({path})",
                        "WARN",
                        f"DOM text differs significantly from raw HTML (similarity {ratio:.0%}; raw {raw_len} vs rendered {rendered_len} chars)",
                    )
                )
            else:
                results.append(
                    CheckResult(
                        "JS Rendering",
                        f"SSR Hydration ({path})",
                        "PASS",
                        f"SSR content matches rendered DOM (similarity {ratio:.0%}; raw {raw_len} vs rendered {rendered_len} chars)",
                    )
                )

            all_errors = console_errors + page_errors
            if all_errors:
                results.append(
                    CheckResult(
                        "JS Rendering",
                        f"Console Errors ({path})",
                        "WARN",
                        f"{len(all_errors)} console/page error(s): {all_errors[0][:120]}",
                    )
                )
            else:
                results.append(
                    CheckResult("JS Rendering", f"Console Errors ({path})", "PASS", "0 console/page errors")
                )

        browser.close()

    return results, js_reports


# ---------------------------------------------------------------------------
# 5. Google Search Console URL Inspection API
# ---------------------------------------------------------------------------
def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def get_gsc_access_token(key_path: str) -> str:
    """Obtain an OAuth2 access token from service_account.json."""
    try:
        from google.auth.transport.requests import Request as GoogleAuthRequest
        from google.oauth2 import service_account

        creds = service_account.Credentials.from_service_account_file(key_path, scopes=[GSC_SCOPE])
        creds.refresh(GoogleAuthRequest())
        return str(creds.token)
    except ImportError:
        pass

    # Fallback using cryptography (RS256 JWT assertion) when google-auth is not installed
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding

    with open(key_path, "r", encoding="utf-8") as f:
        sa = json.load(f)

    now = int(time.time())
    token_uri = sa.get("token_uri", "https://oauth2.googleapis.com/token")
    header = _b64url(json.dumps({"alg": "RS256", "typ": "JWT"}).encode("utf-8"))
    claims = _b64url(
        json.dumps(
            {
                "iss": sa["client_email"],
                "scope": GSC_SCOPE,
                "aud": token_uri,
                "iat": now,
                "exp": now + 3600,
            }
        ).encode("utf-8")
    )
    signing_input = f"{header}.{claims}".encode("ascii")
    private_key = serialization.load_pem_private_key(sa["private_key"].encode("utf-8"), password=None)
    signature = private_key.sign(signing_input, padding.PKCS1v15(), hashes.SHA256())
    assertion = f"{header}.{claims}.{_b64url(signature)}"

    resp = requests.post(
        token_uri,
        data={
            "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
            "assertion": assertion,
        },
        timeout=20,
    )
    resp.raise_for_status()
    return str(resp.json()["access_token"])


def inspect_gsc_url(url: str, site_url: str, access_token: str) -> dict[str, str]:
    session = get_session()
    try:
        resp = session.post(
            GSC_INSPECT_ENDPOINT,
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json",
            },
            json={"inspectionUrl": url, "siteUrl": site_url},
            timeout=20,
        )
        if resp.status_code != 200:
            err_msg = resp.text[:200].replace("\n", " ")
            return {
                "url": url,
                "verdict": "FAIL",
                "coverageState": f"API HTTP {resp.status_code}: {err_msg}",
                "lastCrawlTime": "-",
            }
        data = resp.json()
        idx = data.get("inspectionResult", {}).get("indexStatusResult", {})
        return {
            "url": url,
            "verdict": str(idx.get("verdict") or "NEUTRAL"),
            "coverageState": str(idx.get("coverageState") or "Unknown"),
            "lastCrawlTime": str(idx.get("lastCrawlTime") or "-"),
        }
    except Exception as exc:
        return {
            "url": url,
            "verdict": "FAIL",
            "coverageState": f"Request error: {exc}",
            "lastCrawlTime": "-",
        }


def audit_gsc_indexing(
    urls: list[str],
    site_url: str,
    key_path: str,
    max_urls: int = GSC_DAILY_QUOTA,
    workers: int = 8,
) -> tuple[list[CheckResult], list[dict[str, str]]]:
    results: list[CheckResult] = []
    if not os.path.isfile(key_path):
        results.append(
            CheckResult(
                "Search Console",
                "URL Inspection API",
                "WARN",
                f"{key_path} not found; skipped GSC URL Inspection API check",
            )
        )
        return results, []

    try:
        access_token = get_gsc_access_token(key_path)
    except Exception as exc:
        results.append(
            CheckResult("Search Console", "OAuth2 Auth", "FAIL", f"Failed to authenticate with {key_path}: {exc}")
        )
        return results, []

    target_urls = urls[:max_urls] if max_urls > 0 else urls
    if len(urls) > len(target_urls):
        results.append(
            CheckResult(
                "Search Console",
                "Quota Cap",
                "WARN",
                f"Inspected first {len(target_urls)} of {len(urls)} URLs (daily quota limit: {GSC_DAILY_QUOTA}/day)",
            )
        )

    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        rows = list(pool.map(lambda u: inspect_gsc_url(u, site_url, access_token), target_urls))

    verdict_counts = Counter(r["verdict"] for r in rows)
    fail_n = verdict_counts.get("FAIL", 0)
    neutral_n = verdict_counts.get("NEUTRAL", 0)
    pass_n = verdict_counts.get("PASS", 0)

    status = "FAIL" if fail_n > 0 else ("WARN" if neutral_n > 0 else "PASS")
    results.append(
        CheckResult(
            "Search Console",
            f"URL Inspection ({site_url})",
            status,
            f"PASS: {pass_n}, NEUTRAL: {neutral_n}, FAIL: {fail_n} across {len(rows)} URL(s)",
        )
    )
    return results, rows


# ---------------------------------------------------------------------------
# Report Generation
# ---------------------------------------------------------------------------
def format_list_section(title: str, items: list[str], limit: int = 30) -> list[str]:
    if not items:
        return []
    lines = [f"### {title} ({len(items)})", ""]
    for item in items[:limit]:
        lines.append(f"- `{item}`")
    if len(items) > limit:
        lines.append(f"- ... and {len(items) - limit} more")
    lines.append("")
    return lines


def build_markdown_report(
    base_url: str,
    elapsed_s: float,
    all_results: list[CheckResult],
    robots_text: str,
    sitemap_meta: dict[str, Any],
    page_details: dict[str, Any],
    js_reports: list[dict[str, Any]],
    gsc_rows: list[dict[str, str]] | None = None,
    gsc_site: str = "",
) -> str:
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    counts = Counter(r.status for r in all_results)

    lines: list[str] = [
        f"# SEO, Sitemap, and Indexing Audit Report",
        "",
        f"- **Target URL:** `{base_url}`",
        f"- **Generated:** `{now_str}`",
        f"- **Duration:** `{elapsed_s:.1f}s`",
        f"- **User-Agent:** `{GOOGLEBOT_UA}`",
        "",
        "## Summary Counts",
        "",
        "| Status | Count |",
        "| --- | ---: |",
        f"| PASS | {counts['PASS']} |",
        f"| WARN | {counts['WARN']} |",
        f"| FAIL | {counts['FAIL']} |",
        f"| **Total Checks** | **{len(all_results)}** |",
        "",
        "## Check Results Overview",
        "",
        "| Category | Check | Status | Details |",
        "| --- | --- | --- | --- |",
    ]

    for r in all_results:
        msg = r.message.replace("|", "\\|")
        lines.append(f"| {r.category} | {r.target} | **{r.status}** | {msg} |")
    lines.append("")

    # Section 1: robots.txt
    lines.extend(["## 1. robots.txt", ""])
    if robots_text:
        lines.extend(["```text", robots_text.strip(), "```", ""])

    # Section 2: Sitemap
    lines.extend(
        [
            "## 2. Sitemap Details",
            "",
            f"- **Sitemaps checked:** {', '.join(f'`{s}`' for s in sitemap_meta['sitemaps_checked'])}",
            f"- **Total URLs:** {sitemap_meta['total_urls']}",
            f"- **Unique URLs:** {sitemap_meta['unique_urls']}",
            "",
        ]
    )
    if sitemap_meta["duplicates"]:
        lines.extend(
            format_list_section(
                "Duplicate Sitemap URLs",
                [f"{u} (x{c})" for u, c in sitemap_meta["duplicates"].items()],
            )
        )
    if sitemap_meta["invalid_lastmods"]:
        lines.extend(
            format_list_section(
                "Invalid or Timezone-less <lastmod> Dates",
                [f"{u} -> {lm}" for u, lm in sitemap_meta["invalid_lastmods"]],
            )
        )

    # Section 3: Live Page Findings
    lines.extend(["## 3. Live Page Findings", ""])
    lines.extend(format_list_section("Non-200 Status / Errors", page_details["status_failures"]))
    lines.extend(format_list_section("Redirect Chains", page_details["redirect_warns"]))
    lines.extend(format_list_section("Oversized HTML (> 2 MB)", page_details["oversized_html"]))
    lines.extend(
        format_list_section(
            "Oversized CSS/JS Assets (> 2 MB)",
            [f"{u} ({sz / (1024 * 1024):.2f} MB)" for u, sz in page_details["oversized_assets"]],
        )
    )
    lines.extend(format_list_section("noindex Pages in Sitemap", page_details["noindex_pages"]))
    lines.extend(format_list_section("nofollow Pages in Sitemap", page_details["nofollow_pages"]))
    lines.extend(format_list_section("Missing <title>", page_details["missing_title"]))
    if page_details["dup_titles"]:
        lines.extend(
            format_list_section(
                "Duplicate <title> Tags",
                [f"{t!r} -> {', '.join(paths)}" for t, paths in page_details["dup_titles"].items()],
            )
        )
    lines.extend(format_list_section("Title Length Outside 30-60 Chars", page_details["title_len_warns"], limit=40))
    lines.extend(format_list_section("Missing Meta Description", page_details["missing_desc"]))
    if page_details["dup_descs"]:
        lines.extend(
            format_list_section(
                "Duplicate Meta Descriptions",
                [f"{d[:80]!r}... -> {', '.join(paths)}" for d, paths in page_details["dup_descs"].items()],
            )
        )
    lines.extend(format_list_section("Meta Description Length Outside 120-160 Chars", page_details["desc_len_warns"], limit=40))
    lines.extend(format_list_section("Canonical Issues", page_details["canonical_issues"]))
    lines.extend(format_list_section("H1 Count != 1", page_details["h1_issues"]))

    if page_details["missing_alt_pages"]:
        items = [f"{p}: {', '.join(imgs[:5])}" for p, imgs in page_details["missing_alt_pages"].items()]
        lines.extend(format_list_section("Pages with <img> Missing alt Attribute", items))

    if page_details["empty_alt_pages"]:
        items = [f"{p}: {', '.join(imgs[:5])}" for p, imgs in page_details["empty_alt_pages"].items()]
        lines.extend(format_list_section("Pages with <img> Empty alt=''", items))

    # Section 4: JS Rendering
    if js_reports:
        lines.extend(
            [
                "## 4. Playwright JS Rendering Check",
                "",
                "| URL | Raw Text Chars | Rendered Text Chars | Similarity | Console/Page Errors |",
                "| --- | ---: | ---: | ---: | ---: |",
            ]
        )
        for jr in js_reports:
            errs = len(jr["console_errors"]) + len(jr["page_errors"])
            lines.append(
                f"| `{jr['url']}` | {jr['raw_len']:,} | {jr['rendered_len']:,} | {jr['similarity']:.0%} | {errs} |"
            )
        lines.append("")
        for jr in js_reports:
            all_errs = jr["console_errors"] + jr["page_errors"]
            if all_errs:
                lines.append(f"### Console Errors on `{jr['url']}`")
                lines.append("")
                for e in all_errs[:10]:
                    lines.append(f"- `{e}`")
                lines.append("")

    # Section 5: Google Search Console URL Inspection
    if gsc_rows:
        gsc_counts = Counter(r["verdict"] for r in gsc_rows)
        lines.extend(
            [
                "## 5. Google Search Console URL Inspection",
                "",
                f"- **Property (`siteUrl`):** `{gsc_site}`",
                f"- **Inspected URLs:** {len(gsc_rows)} (PASS: {gsc_counts.get('PASS', 0)}, NEUTRAL: {gsc_counts.get('NEUTRAL', 0)}, FAIL: {gsc_counts.get('FAIL', 0)})",
                "",
                "| URL | Verdict | Coverage State | Last Crawl Time |",
                "| --- | --- | --- | --- |",
            ]
        )
        for row in gsc_rows:
            cov = row["coverageState"].replace("|", "\\|")
            lines.append(
                f"| `{row['url']}` | **{row['verdict']}** | {cov} | `{row['lastCrawlTime']}` |"
            )
        lines.append("")

    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Run SEO, Sitemap, and Indexing Audit.")
    parser.add_argument(
        "base_url",
        nargs="?",
        default=os.environ.get("SEO_AUDIT_URL", "https://sorts-vahan.vercel.app"),
        help="Target site base URL (default: https://sorts-vahan.vercel.app)",
    )
    parser.add_argument("--output", default="seo_report.md", help="Output Markdown report path")
    parser.add_argument("--workers", type=int, default=16, help="Concurrent HTTP workers")
    parser.add_argument("--skip-js", action="store_true", help="Skip Playwright JS rendering check")
    parser.add_argument(
        "--gsc-key",
        default=os.environ.get("GSC_SERVICE_ACCOUNT_KEY", "service_account.json"),
        help="Path to Google Search Console service_account.json",
    )
    parser.add_argument(
        "--gsc-site",
        default=os.environ.get("GSC_SITE_URL", ""),
        help="GSC property siteUrl (e.g. https://your-domain.com/ or sc-domain:your-domain.com)",
    )
    parser.add_argument(
        "--gsc-limit",
        type=int,
        default=GSC_DAILY_QUOTA,
        help="Max URLs to inspect via GSC API (default: 2000/day quota)",
    )
    parser.add_argument("--skip-gsc", action="store_true", help="Skip Google Search Console URL Inspection API check")
    args = parser.parse_args()

    base_url = args.base_url.rstrip("/")
    gsc_site = args.gsc_site.strip() or f"{base_url}/"
    start = time.time()

    print(f"Starting SEO audit for {base_url} ...")

    all_results: list[CheckResult] = []

    print("[1/4] Checking /robots.txt ...")
    robots_results, robots_text = audit_robots_txt(base_url)
    all_results.extend(robots_results)

    print("[2/4] Checking /sitemap.xml ...")
    sitemap_results, sitemap_urls, sitemap_meta = audit_sitemaps(base_url)
    all_results.extend(sitemap_results)

    print(f"[3/4] Auditing {len(sitemap_urls)} live pages with Googlebot User-Agent ...")
    page_results, _page_audits, page_details = audit_pages(sitemap_urls, workers=args.workers)
    all_results.extend(page_results)

    js_reports: list[dict[str, Any]] = []
    if not args.skip_js:
        print("[4/5] Running Playwright JS rendering check on homepage + 2 sample routes ...")
        js_results, js_reports = audit_js_rendering(base_url, sitemap_urls)
        all_results.extend(js_results)

    gsc_rows: list[dict[str, str]] = []
    if not args.skip_gsc:
        print(f"[5/5] Checking Google Search Console URL Inspection API ({gsc_site}) ...")
        gsc_results, gsc_rows = audit_gsc_indexing(
            urls=sitemap_urls,
            site_url=gsc_site,
            key_path=args.gsc_key,
            max_urls=args.gsc_limit,
        )
        all_results.extend(gsc_results)

    elapsed = time.time() - start
    report_md = build_markdown_report(
        base_url=base_url,
        elapsed_s=elapsed,
        all_results=all_results,
        robots_text=robots_text,
        sitemap_meta=sitemap_meta,
        page_details=page_details,
        js_reports=js_reports,
        gsc_rows=gsc_rows,
        gsc_site=gsc_site,
    )

    with open(args.output, "w", encoding="utf-8") as f:
        f.write(report_md)

    counts = Counter(r.status for r in all_results)
    print(f"\nReport written to {args.output} in {elapsed:.1f}s\n")
    print("| Status | Count |")
    print("| --- | ---: |")
    print(f"| PASS | {counts['PASS']} |")
    print(f"| WARN | {counts['WARN']} |")
    print(f"| FAIL | {counts['FAIL']} |")

    return 1 if counts["FAIL"] > 0 else 0


if __name__ == "__main__":
    sys.exit(main())
