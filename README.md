<p align="left">
  <img src="assets/aviation-edge-logo.webp" alt="Aviation Edge" width="300">
</p>

# Aviation Edge NOTAM API — Real-Time and Historical Airport & FIR NOTAM Data

The Aviation Edge NOTAM API delivers global **Notice to Air Missions (NOTAM)** data in JSON over REST. Retrieve current and historical notices for airports and flight information regions (FIRs), including operational notices, airspace restrictions and temporary changes affecting aviation.

Built for developers integrating structured NOTAM records into aviation applications, airport monitoring dashboards, analytical platforms and flight planning support tools.

[**Get an API key & pricing**](https://aviation-edge.com/premium-api/?utm_source=github&utm_medium=referral&utm_campaign=notam_api&utm_content=readme_top_access) · [NOTAM API product page](https://aviation-edge.com/notam-api/?utm_source=github&utm_medium=referral&utm_campaign=notam_api&utm_content=readme_top_product) · [API documentation](https://aviation-edge.com/developers/?utm_source=github&utm_medium=referral&utm_campaign=notam_api&utm_content=readme_top_docs#notams) · [Contact Aviation Edge](https://aviation-edge.com/contact/?utm_source=github&utm_medium=referral&utm_campaign=notam_api&utm_content=readme_top_contact)

> **API access:** An active Aviation Edge subscription and API key are required. The request examples use `API_KEY` as a placeholder; no live credentials or real NOTAM datasets are provided here. One Aviation Edge API subscription also gives access to other included aviation endpoints, subject to the selected plan's monthly API call allowance.

## Key features

| Capability | Details |
| --- | --- |
| Coverage | Global airport and FIR NOTAM data |
| Current & historical data | Active notices and historical records dating back to 2024 |
| Location filters | IATA airport code, ICAO airport code or universal airport/FIR location code |
| Historical queries | Optional start and end dates; no maximum date range |
| Response | JSON records with identifiers, classification, UTC validity timestamps and NOTAM text |
| Access | HTTPS REST API using an API key; no pagination limit |

## Quickstart

**Endpoint:** `GET https://aviation-edge.com/v2/public/notams`

Request current airport NOTAMs using an ICAO code:

```bash
curl --get 'https://aviation-edge.com/v2/public/notams' \
  --data-urlencode 'key=API_KEY' \
  --data-urlencode 'icao=LFPO'
```

Replace `API_KEY` with your own subscription key when testing locally. For production integrations, store the key in a server-side environment variable or secrets manager and avoid logging full request URLs. The [ready-to-run examples](#integration-examples) read the key from an environment variable.

## Request examples

Use **one** location selector (`icao`, `iata` or `location`) and **one** code per request. Historical date filters are optional and use `YYYY-MM-DD`.

**Current airport NOTAMs by IATA code:**

```text
https://aviation-edge.com/v2/public/notams?key=API_KEY&iata=ORY
```

**Current airport NOTAMs by ICAO code:**

```text
https://aviation-edge.com/v2/public/notams?key=API_KEY&icao=LFPO
```

**Current FIR NOTAMs by location code:**

```text
https://aviation-edge.com/v2/public/notams?key=API_KEY&location=LFFF
```

**Historical airport NOTAMs:**

```text
https://aviation-edge.com/v2/public/notams?key=API_KEY&icao=LFPO&date_from=2025-01-01&date_to=2025-01-31
```

**Historical FIR NOTAMs:**

```text
https://aviation-edge.com/v2/public/notams?key=API_KEY&location=LFFF&date_from=2025-01-01&date_to=2025-01-31
```

The universal `location` filter also accepts airport codes, for example `location=LFPO` or `location=ORY`. Other non-airport locations are not supported.

## Request parameters

| Parameter | Type | Requirement | Description |
| --- | --- | --- | --- |
| `key` | string | Required | Your Aviation Edge API key |
| `icao` | string | Location selector | ICAO airport code (e.g. `LFPO`) |
| `iata` | string | Location selector | IATA airport code (e.g. `ORY`) |
| `location` | string | Location selector | ICAO, IATA or FIR location code (e.g. `LFFF`) |
| `date_from` | date string | Optional | Start date for the NOTAM validity period, `YYYY-MM-DD` |
| `date_to` | date string | Optional | End date for the NOTAM validity period, `YYYY-MM-DD` |

Historical records are available from 2024. There is no maximum date range or pagination limit. For efficient processing, request the time span relevant to your application; larger queries may return larger responses.

## Example JSON response

A successful request with matching records returns an array. This is a **fictional, synthetic example** showing the response format only. The identifiers and notice text are invented; it is not an actual or usable NOTAM.

```json
[
  {
    "location": "xxxx",
    "number": "a0000/26",
    "class": "international",
    "startdateutc": "2026-01-15t09:00:00",
    "enddateutc": "2026-01-15t11:00:00",
    "condition": "a0000/26 notamn q) xxxx/qxxxx/iv/bo/a /000/999/0000n00000e000 a) xxxx b) 2601150900 c) 2601151100 e) synthetic example only, not an operational notice."
  }
]
```

| Field | Type | Description |
| --- | --- | --- |
| `location` | string | Airport ICAO code or FIR location code |
| `number` | string | NOTAM reference number |
| `class` | string | NOTAM classification |
| `startdateutc` | string | Start of the NOTAM validity window in UTC |
| `enddateutc` | string | End of the NOTAM validity window in UTC |
| `condition` | string | Full NOTAM text, with original line breaks replaced by spaces to preserve separation between fields and words |

The timestamp strings may omit a UTC suffix; parse them explicitly as UTC. A validity window is not a definitive indicator of operational status, since notices may have scheduled periods or may be replaced or cancelled.

### Handling responses

- **200 OK** with an array: matching records.
- **200 OK** with `{"error":"No Record Found","success":false}`: no matching records.
- For unexpected HTTP or response errors, check the endpoint, request parameters and subscription status. Do not treat an unrecognized response as an empty result.

See the [integration notes](docs/integration.md) for credential handling and response interpretation.

## Integration examples

| Resource | Purpose |
| --- | --- |
| [Python](examples/python/get_notams.py) | Fetch records using the standard library |
| [JavaScript / Node.js](examples/javascript/get_notams.js) | Fetch records using native `fetch`; includes UTC validity helpers |
| [PHP](examples/php/get_notams.php) | Fetch records using the cURL extension |
| [cURL](examples/curl/get_notams.sh) | Make requests in a shell |
| [OpenAPI 3.0 specification](openapi.yaml) | Inspect the API contract or import it into compatible tools |
| [Postman collection](postman/NOTAM_API.postman_collection.json) | Import ready-made airport and FIR requests |
| [Synthetic JSON fixture](examples/fixtures/synthetic-notams.json) | Examine the format without using an API key or making network requests |

Set `AVIATION_EDGE_API_KEY` to your own key in your local environment before running the examples. Do not commit credentials.

```bash
python3 examples/python/get_notams.py icao LFPO
node examples/javascript/get_notams.js location LFFF 2025-01-01 2025-01-31
php examples/php/get_notams.php iata ORY
bash examples/curl/get_notams.sh icao LFPO
```

## Typical use cases

- Airport dashboards: surface notices for a selected airport alongside other aviation information.
- Airspace and FIR monitoring: organize notices by flight information region.
- Historical research: study NOTAM validity periods and notice text over time.
- Aviation analytics: identify patterns in notices and enrich internal datasets.
- Aviation software: integrate NOTAM information into existing planning and monitoring workflows for informational use.

## Frequently asked questions

**Do I need a separate API key for NOTAMs?**  
An Aviation Edge API subscription provides access to the NOTAM API and other included APIs under the plan's monthly call allowance.

**Can I retrieve airport and FIR NOTAMs?**  
Yes. Use either airport identifier or the universal `location` parameter for airport and FIR codes.

**Can I request historical NOTAMs?**  
Yes. Historical records date back to 2024; use the optional validity-date filters. There is no maximum date range per request.

**Can I request multiple airports or FIRs at once?**  
One location code is supported per request. Make separate requests for other locations.

**Can I use the examples without an API subscription?**  
You can review the documentation and synthetic fixture without credentials. Live API requests require an active subscription and your own API key.

**Can I use the API in a commercial application?**  
Commercial integration is subject to the applicable Aviation Edge subscription and [Terms and Conditions](https://aviation-edge.com/api-terms-of-service/). Contact Aviation Edge for requirements outside the standard license.

## Access and support

Compare available plans and discounted testing options on the [API pricing page](https://aviation-edge.com/premium-api/?utm_source=github&utm_medium=referral&utm_campaign=notam_api&utm_content=readme_bottom_access).

For integration help, coverage questions, custom requirements or licensing enquiries, [contact Aviation Edge](https://aviation-edge.com/contact/?utm_source=github&utm_medium=referral&utm_campaign=notam_api&utm_content=readme_bottom_contact). To report documentation issues, open a GitHub issue without sharing API keys or actual data. For sensitive issues, follow the [security policy](SECURITY.md).

## License and data use

Example integration code and offline tests are licensed under the [MIT License](LICENSE), as described in [NOTICE.md](NOTICE.md). API access, services and underlying data are not included in that license and are governed separately by the [Aviation Edge Terms and Conditions](https://aviation-edge.com/api-terms-of-service/).

The API is for informational use and is not a substitute for official or certified aviation information or systems used for navigation, flight operations or safety-critical decisions. Always consult relevant official sources where applicable.
