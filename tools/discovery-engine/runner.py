"""Bounded, permission-first discovery worker. Python standard library only."""
import argparse
import datetime
import http.client
import ipaddress
import json
import os
import socket
import ssl
import time
import urllib.parse
import urllib.robotparser
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

AGENT = "FreshPickDiscovery/0.1"
MAX_BYTES = 1_000_000
BUSINESS_TYPES = {
    "Restaurant": "Restaurant", "CafeOrCoffeeShop": "Café",
    "Bakery": "Bakery", "GroceryStore": "Grocery", "FoodEstablishment": "Home kitchen",
}
SERVICE_TYPES = {"Plumber":"Plumbing","Electrician":"Electrical","HousePainter":"Painting","HVACBusiness":"HVAC","Locksmith":"Locksmith","MovingCompany":"Moving","RoofingContractor":"Roofing","GeneralContractor":"General contracting"}
BLOCKED_HOSTS = ("facebook.com", "instagram.com", "tiktok.com", "google.com", "linkedin.com", "x.com", "twitter.com")
def clean(value, limit):
    return " ".join(value.split())[:limit] if isinstance(value, str) else ""

def safe_url(value):
    if not isinstance(value, str) or len(value) > 500:
        raise ValueError("Invalid URL")
    u = urllib.parse.urlsplit(value)
    if u.scheme != "https" or not u.hostname or u.username or u.password or u.port not in (None, 443):
        raise ValueError("HTTPS public URL required")
    if any(x in k.lower() for k, _ in urllib.parse.parse_qsl(u.query) for x in ("token", "secret", "password", "session", "api_key", "apikey", "authorization")):
        raise ValueError("Credential-like URL")
    return u._replace(fragment="").geturl()

def public_addresses(host):
    addresses = sorted({r[4][0] for r in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)})
    if not addresses or any(not ipaddress.ip_address(addr).is_global for addr in addresses):
        raise ValueError("Non-public destination")
    return addresses

class PinnedHTTPS(http.client.HTTPSConnection):
    def connect(self):
        # Connect only to a previously checked address, preserving TLS SNI/hostname.
        address = public_addresses(self.host)[0]
        raw = socket.create_connection((address, self.port), timeout=self.timeout)
        try:
            self.sock = ssl.create_default_context().wrap_socket(raw, server_hostname=self.host)
        except BaseException:
            raw.close()
            raise

def request(url, method="GET", headers=None, body=None):
    u = urllib.parse.urlsplit(safe_url(url))
    conn = PinnedHTTPS(u.hostname, 443, timeout=12)
    try:
        target = (u.path or "/") + ("?" + u.query if u.query else "")
        conn.request(method, target, body=body, headers={"User-Agent": AGENT, "Accept-Encoding": "identity", **(headers or {})})
        response = conn.getresponse()
        # No automatic redirects, proxy use, cookies or decompression.
        if not 200 <= response.status < 300:
            raise ValueError("HTTP status " + str(response.status))
        if response.getheader("Content-Encoding", "identity").lower() != "identity":
            raise ValueError("Unexpected encoding")
        data = response.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise ValueError("Response too large")
        return data
    finally:
        conn.close()

def permitted_fetch(url):
    url = safe_url(url)
    u = urllib.parse.urlsplit(url)
    if any(u.hostname == host or u.hostname.endswith("." + host) for host in BLOCKED_HOSTS):
        raise ValueError("Use an approved source-specific integration")
    robots = urllib.robotparser.RobotFileParser()
    # Fail closed if robots cannot be checked, including 404, in this pilot.
    rules = request(urllib.parse.urlunsplit((u.scheme, u.netloc, "/robots.txt", "", ""))).decode("utf-8", "replace")
    robots.parse(rules.splitlines())
    if not robots.can_fetch(AGENT, url):
        raise ValueError("Robots rules prohibit acquisition")
    delay = robots.crawl_delay(AGENT) or robots.crawl_delay("*") or 1
    if delay > 10:
        raise ValueError("Source requires slower scheduling")
    time.sleep(max(1, delay))
    return request(url).decode("utf-8", "replace")

class JsonLdParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.collect = False
        self.parts = []
        self.nodes = []
    def handle_starttag(self, tag, attrs):
        if tag == "script" and dict(attrs).get("type", "").lower() == "application/ld+json":
            self.collect = True
            self.parts = []
    def handle_data(self, data):
        if self.collect:
            self.parts.append(data)
    def handle_endtag(self, tag):
        if tag == "script" and self.collect:
            self.collect = False
            try:
                self.nodes.append(json.loads("".join(self.parts)))
            except (ValueError, RecursionError):
                pass

def nodes(value, depth=0):
    if depth > 12:
        return
    if isinstance(value, list):
        for item in value:
            yield from nodes(item, depth+1)
    elif isinstance(value, dict):
        if "@type" in value:
            yield value
        for key in ("@graph", "mainEntity", "itemListElement", "item", "hasMenu", "hasMenuSection", "hasMenuItem", "makesOffer", "itemOffered", "offers"):
            if key in value:
                yield from nodes(value[key], depth+1)

def types(node):
    v = node.get("@type", [])
    return [v] if isinstance(v, str) else v if isinstance(v, list) else []

def extract_business(html, source, observed, service=False):
    mapping = SERVICE_TYPES if service else BUSINESS_TYPES
    parser = JsonLdParser()
    parser.feed(html)
    all_nodes = list(nodes(parser.nodes))
    businesses = [n for n in all_nodes if any(isinstance(t, str) and t in mapping for t in types(n)) and clean(n.get("name"),150)]
    # Ambiguous multi-business pages require human resolution.
    if len(businesses) != 1:
        return None
    business = businesses[0]
    specific = [mapping[t] for t in types(business) if isinstance(t,str) and t in mapping and t != "FoodEstablishment"]
    # Do not infer a generic establishment as a home kitchen.
    if len(set(specific)) != 1:
        return None
    address = business.get("address")
    area = clean(address.get("addressLocality"),100) if isinstance(address,dict) else ""
    country = address.get("addressCountry") if isinstance(address,dict) else None
    if isinstance(country,dict):
        country = country.get("name")
    if clean(country,80).lower() not in ("lk","lka","sri lanka") or not area:
        return None
    # Only extract explicitly nested offerings belonging to this business.
    products = sorted({clean(n.get("name"),120) for n in nodes(business) if any(t in (("Service",) if service else ("Product","MenuItem")) for t in types(n)) and clean(n.get("name"),120)})[:10]
    if service:
        return {"kind":"service_business","name":clean(business.get("name"),150),"category":specific[0],"area":area,"offerings":products,"sourceUrl":safe_url(source["url"]),"authorizationReference":source["authorizationReference"],"retrievedAt":observed}
    return {"name":clean(business.get("name"),150),"category":specific[0],"area":area,
            "sourceUrl":safe_url(source["url"]),"products":products,
            "authorizationReference":source["authorizationReference"],"retrievedAt":observed}

def extract_feed(xml, source, observed):
    if "<!DOCTYPE" in xml.upper() or "<!ENTITY" in xml.upper():
        raise ValueError("DTD/entity declarations not accepted")
    root = ET.fromstring(xml)
    out = []
    for item in (root.findall("./channel/item") + root.findall("{http://www.w3.org/2005/Atom}entry"))[:20]:
        atom = "{http://www.w3.org/2005/Atom}"
        title = clean(item.findtext("title") or item.findtext(atom+"title"),200)
        link = item.findtext("link")
        if not link:
            element = item.find(atom+"link")
            link = element.get("href") if element is not None else None
        try:
            link = safe_url(link)
        except ValueError:
            continue
        if title:
            out.append({"kind":"news_reference","title":title,"url":link,
                        "published":clean(item.findtext("pubDate") or item.findtext(atom+"published") or item.findtext(atom+"updated"),80),
                        "sourceUrl":source["url"],"retrievedAt":observed,
                        "authorizationReference":source["authorizationReference"]})
    return out

def run(sources):
    if not isinstance(sources,list) or not 1 <= len(sources) <= 20:
        raise ValueError("Configure 1–20 explicitly approved sources")
    result = {"businesses":[],"serviceBusinesses":[],"news":[],"errors":0}
    observed = datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00","Z")
    for source in sources:
        try:
            if not isinstance(source,dict) or source.get("kind") not in ("business","service","rss") or not 5 <= len(clean(source.get("authorizationReference"),301)) <= 300:
                raise ValueError("Source authorization required")
            url = safe_url(source["url"])
            source = {**source,"url":url,"authorizationReference":clean(source["authorizationReference"],300)}
            content = permitted_fetch(url)
            if source["kind"] in ("business","service"):
                service = source["kind"] == "service"
                business = extract_business(content, source, observed, service=service)
                if business:
                    result["serviceBusinesses" if service else "businesses"].append(business)
                else:
                    result["errors"] += 1
            else:
                result["news"].extend(extract_feed(content,source,observed))
        except Exception:
            # Avoid printing source data, URLs or tokens to public CI logs.
            result["errors"] += 1
        finally:
            time.sleep(1)
    return result

def publish(records):
    endpoint = os.environ.get("FRESHPICK_INGEST_URL","")
    secret = os.environ.get("FRESHPICK_DISCOVERY_INGEST_SECRET","")
    if len(secret) < 32 or not endpoint:
        raise ValueError("Configure ingestion endpoint and scoped secret")
    u = urllib.parse.urlsplit(safe_url(endpoint))
    if u.path != "/api/internal/discovery/ingest" or u.query:
        raise ValueError("Expected dedicated ingestion endpoint")
    if u.hostname not in ("www.freshpick.lk","freshpick.lk") and u.hostname != os.environ.get("FRESHPICK_INGEST_STAGING_HOST"):
        raise ValueError("Unapproved ingestion destination")
    if not records:
        return {"created":0,"duplicates":0}
    body = json.dumps({"records":records},ensure_ascii=False).encode("utf-8")
    response = json.loads(request(endpoint,"POST",{"Content-Type":"application/json","Authorization":"Bearer "+secret},body))
    return {"created":int(response["created"]),"duplicates":int(response["duplicates"])}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--sources",required=True)
    parser.add_argument("--output",required=True)
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    path = Path(args.sources)
    if path.stat().st_size > 100_000:
        raise ValueError("Source registry too large")
    result = run(json.loads(path.read_text()))
    # Local/private JSON export only; do not upload to a public repository artifact.
    out = Path(args.output)
    fd = os.open(out,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
    with os.fdopen(fd,"w") as f:
        json.dump(result,f,ensure_ascii=False)
    summary = {"businesses":len(result["businesses"]),"serviceBusinesses":len(result["serviceBusinesses"]),"news":len(result["news"]),"errors":result["errors"]}
    if args.publish:
        summary.update(publish(result["businesses"]))
    print(json.dumps(summary))
    if result["errors"]:
        raise SystemExit(1)

if __name__ == "__main__":
    try:
        main()
    except Exception:
        raise SystemExit("Discovery run failed; check configuration and source permissions.") from None
