import unittest
from unittest.mock import patch
from runner import extract_business, extract_feed, safe_url, permitted_fetch, public_addresses, run
import json

SOURCE={"url":"https://example.com/bakery","authorizationReference":"Synthetic test permission"}
OBSERVED="2026-11-29T00:00:00Z"
def html(data):
    return '<script type="application/ld+json">'+json.dumps(data)+'</script>'
class DiscoveryTests(unittest.TestCase):
    def test_business(self):
        record=extract_business(html({"@type":"Bakery","name":"Example Bakery","address":{"addressLocality":"Colombo","addressCountry":"LK"},"makesOffer":{"@type":"Offer","itemOffered":{"@type":"Product","name":"Bread"}}}),SOURCE,OBSERVED)
        self.assertEqual(record["category"],"Bakery")
        self.assertEqual(record["products"],["Bread"])
        self.assertEqual(record["area"],"Colombo")
    def test_ambiguous_and_unverified_location(self):
        a={"@type":"Bakery","name":"A","address":{"addressLocality":"Colombo","addressCountry":"LK"}}
        self.assertIsNone(extract_business(html([a,{**a,"name":"B"}]),SOURCE,OBSERVED))
        self.assertIsNone(extract_business(html({**a,"address":{"addressLocality":"Colombo"}}),SOURCE,OBSERVED))
    def test_service_export_is_distinct(self):
        record=extract_business(html({"@type":"Plumber","name":"Example Plumbing","address":{"addressLocality":"Colombo","addressCountry":"LK"},"makesOffer":{"@type":"Offer","itemOffered":{"@type":"Service","name":"Pipe repairs"}}}),SOURCE,OBSERVED,service=True)
        self.assertEqual(record["category"],"Plumbing")
        self.assertEqual(record["offerings"],["Pipe repairs"])
        self.assertNotIn("products",record)
    def test_rss_metadata_only(self):
        rows=extract_feed("<rss><channel><item><title>Example story</title><link>https://example.com/story</link><description>Do not copy this</description></item></channel></rss>",SOURCE,OBSERVED)
        self.assertEqual(len(rows),1)
        self.assertNotIn("description",rows[0])
    def test_bad_urls_and_entities(self):
        for url in ["http://example.com","https://user:pass@example.com","https://example.com/?access_token=secret"]:
            with self.assertRaises(ValueError):safe_url(url)
        with self.assertRaises(ValueError):extract_feed("<!DOCTYPE a><rss/>",SOURCE,OBSERVED)
    @patch("runner.request")
    def test_robots_and_social_block(self, request):
        request.return_value=b"User-agent: *\nDisallow: /"
        with self.assertRaises(ValueError):permitted_fetch(SOURCE["url"])
        with self.assertRaises(ValueError):permitted_fetch("https://www.instagram.com/example")
        self.assertEqual(request.call_count,1)
    @patch("runner.socket.getaddrinfo")
    def test_private_destination(self, dns):
        dns.return_value=[(2,1,6,"",("127.0.0.1",443))]
        with self.assertRaises(ValueError):public_addresses("example.com")
    @patch("runner.time.sleep")
    @patch("runner.permitted_fetch")
    def test_requires_authorization(self, fetch, sleep):
        result=run([{"kind":"business","url":"https://example.com"}])
        self.assertEqual(result["errors"],1)
        fetch.assert_not_called()
if __name__=="__main__":
    unittest.main()
