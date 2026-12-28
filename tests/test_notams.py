# SPDX-License-Identifier: MIT
import importlib.util
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("get_notams", ROOT / "examples/python/get_notams.py")
notams = importlib.util.module_from_spec(spec)
spec.loader.exec_module(notams)
FIXTURE = json.loads((ROOT / "examples/fixtures/synthetic-notams.json").read_text())


class NotamTests(unittest.TestCase):
    def test_selectors(self):
        for selector, code in [("icao", "LFPO"), ("iata", "ORY"), ("location", "LFFF")]:
            self.assertEqual(notams.build_params(selector, code), {selector: code})

    def test_history(self):
        self.assertEqual(
            notams.build_params("location", "LFFF", "2025-01-01", "2025-01-31"),
            {"location": "LFFF", "date_from": "2025-01-01", "date_to": "2025-01-31"},
        )

    def test_invalid_queries(self):
        for arguments in [
            ("airport", "LFPO"),
            ("icao", "LFPO,LHR"),
            ("icao", ""),
            ("icao", "LFPO", "2025-02-29"),
            ("icao", "LFPO", "2025-02-01", "2025-01-01"),
        ]:
            with self.subTest(arguments=arguments), self.assertRaises(ValueError):
                notams.build_params(*arguments)

    def test_payloads(self):
        self.assertEqual(notams.normalize_records(FIXTURE), FIXTURE)
        self.assertEqual(notams.normalize_records([]), [])
        self.assertEqual(notams.normalize_records({"error": "No Record Found", "success": False}), [])
        for payload in [None, {"error": "Other error", "success": False}, ["unexpected"]]:
            with self.subTest(payload=payload), self.assertRaises(ValueError):
                notams.normalize_records(payload)

    def test_mocked_request(self):
        with patch.object(notams, "urlopen", return_value=io.BytesIO(json.dumps(FIXTURE).encode())) as mocked:
            self.assertEqual(notams.fetch_notams("LOCAL_TEST_ONLY", "icao", "LFPO"), FIXTURE)
            request = mocked.call_args.args[0]
            self.assertEqual(
                parse_qs(urlsplit(request.full_url).query),
                {"key": ["LOCAL_TEST_ONLY"], "icao": ["LFPO"]},
            )
            self.assertEqual(mocked.call_args.kwargs["timeout"], 30)

    def test_placeholder_is_not_sent(self):
        with patch.object(notams, "urlopen") as mocked, self.assertRaises(ValueError):
            notams.fetch_notams("API_KEY", "icao", "LFPO")
        mocked.assert_not_called()


if __name__ == "__main__":
    unittest.main()
