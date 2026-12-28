# SPDX-License-Identifier: MIT
"""Request airport or FIR NOTAMs with a private Aviation Edge API key."""

import argparse
import json
import os
import re
import sys
from datetime import date
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

API_ENDPOINT = "https://aviation-edge.com/v2/public/notams"
SELECTORS = ("icao", "iata", "location")


def validate_date(value):
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("Dates must use YYYY-MM-DD.")
    date.fromisoformat(value)
    return value


def build_params(selector, code, date_from=None, date_to=None):
    if selector not in SELECTORS or not re.fullmatch(r"[A-Za-z0-9]+", code):
        raise ValueError("Provide one location selector and one code.")
    params = {selector: code.upper()}
    if date_from is not None:
        params["date_from"] = validate_date(date_from)
    if date_to is not None:
        params["date_to"] = validate_date(date_to)
    if date_from and date_to and date_from > date_to:
        raise ValueError("date_from must not be later than date_to.")
    return params


def normalize_records(payload):
    if isinstance(payload, list) and all(isinstance(item, dict) for item in payload):
        return payload
    if isinstance(payload, dict) and payload.get("success") is False and payload.get("error") == "No Record Found":
        return []
    raise ValueError("Unexpected API response. Check your request and subscription.")


def fetch_notams(api_key, selector, code, date_from=None, date_to=None):
    if not api_key or api_key == "API_KEY":
        raise ValueError("Set AVIATION_EDGE_API_KEY to your own subscription key.")

    params = build_params(selector, code, date_from, date_to)
    request = Request(
        f"{API_ENDPOINT}?{urlencode({'key': api_key, **params})}",
        headers={"Accept": "application/json"},
    )
    try:
        with urlopen(request, timeout=30) as response:
            payload = json.load(response)
    except HTTPError as error:
        raise RuntimeError(f"API request failed (HTTP {error.code}).") from None
    except (URLError, TimeoutError):
        raise RuntimeError("API request failed. Check connectivity and try again.") from None
    except (ValueError, UnicodeError):
        raise RuntimeError("API returned an unexpected response format.") from None

    return normalize_records(payload)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("selector", choices=SELECTORS)
    parser.add_argument("code")
    parser.add_argument("date_from", nargs="?")
    parser.add_argument("date_to", nargs="?")
    args = parser.parse_args()
    try:
        records = fetch_notams(
            os.environ.get("AVIATION_EDGE_API_KEY"),
            args.selector,
            args.code,
            args.date_from,
            args.date_to,
        )
        print(json.dumps(records, indent=2))
    except (ValueError, RuntimeError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
