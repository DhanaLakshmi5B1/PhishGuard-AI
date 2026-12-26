
import re
import math
import ipaddress
from urllib.parse import urlparse, urlsplit


SUSPICIOUS_KEYWORDS = [
    "login", "verify", "update", "secure",
    "account", "banking", "password", "signin",
    "confirm", "wallet", "free", "payment"
]

SHORTENERS = [
    "bit.ly", "tinyurl.com", "t.co",
    "goo.gl", "is.gd", "cutt.ly"
]


def extract_features(url):

    url = str(url).strip()

    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url):
        url = "http://" + url

    parsed = urlparse(url)

    # Normalize root URLs by removing trailing slash
    if parsed.path == "/" and not parsed.query and not parsed.fragment:
        url = url.rstrip("/")
        parsed = urlparse(url)

    hostname = parsed.hostname or ""
    path = parsed.path or ""
    full_url = url.lower()

    try:
        ipaddress.ip_address(hostname)
        has_ip = 1
    except ValueError:
        has_ip = 0

    domain_parts = hostname.split(".")
    subdomain_count = max(0, len(domain_parts) - 2)

    suspicious_count = sum(
        1 for word in SUSPICIOUS_KEYWORDS
        if word in full_url
    )

    shortening_service = int(
        any(
            hostname == item or hostname.endswith("." + item)
            for item in SHORTENERS
        )
    )

    features = {
        "url_length": len(url),
        "hostname_length": len(hostname),
        "path_length": len(path),
        "dot_count": url.count("."),
        "hyphen_count": url.count("-"),
        "at_count": url.count("@"),
        "question_count": url.count("?"),
        "equal_count": url.count("="),
        "underscore_count": url.count("_"),
        "percent_count": url.count("%"),
        "ampersand_count": url.count("&"),
        "digit_count": sum(char.isdigit() for char in url),
        "special_char_count": sum(
            not char.isalnum() for char in url
        ),
        "has_ip": has_ip,
        "https": int(parsed.scheme == "https"),
        "subdomain_count": subdomain_count,
        "suspicious_keyword_count": suspicious_count,
        "shortening_service": shortening_service
    }

    return features
def normalize_url(url):
    """Remove www. prefix consistently before extracting URL features."""

    value = str(url).strip()

    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", value):
        value = "http://" + value

    parsed = urlsplit(value)
    hostname = (parsed.hostname or "").lower()

    if not hostname:
        return value

    if hostname.startswith("www."):
        hostname = hostname[4:]

    userinfo = ""

    if parsed.username is not None:
        userinfo = parsed.username

        if parsed.password is not None:
            userinfo += ":" + parsed.password

        userinfo += "@"

    host_for_netloc = f"[{hostname}]" if ":" in hostname else hostname

    try:
        port = parsed.port
    except ValueError:
        return value

    netloc = userinfo + host_for_netloc

    if port is not None:
        netloc += f":{port}"

    return parsed._replace(netloc=netloc).geturl()