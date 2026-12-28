# NOTAM API integration notes

## Authentication

The API uses a required `key` query parameter. Get a subscription key from [Aviation Edge](https://aviation-edge.com/premium-api/?utm_source=github&utm_medium=referral&utm_campaign=notam_api&utm_content=integration_guide_access) and supply it when making requests.

The examples expect the key in the `AVIATION_EDGE_API_KEY` environment variable. Configure it in your local environment or secret manager, not in source files or command history. Run network examples only with your own authorized account. API calls may count against your plan allowance.

Use HTTPS from your server or a trusted local environment. A key placed in client-side JavaScript, the browser address bar, screenshots, logs, or exported Postman environments can be exposed. Do not publish request URLs containing a real key. Redact keys in support requests.

## Location and history

Choose one selector and one code per request:

- `icao` for an ICAO airport code.
- `iata` for an IATA airport code.
- `location` for an ICAO airport code, IATA airport code or FIR location code.

The optional `date_from` and `date_to` fields filter the NOTAM validity period. Use `YYYY-MM-DD`. Historical data dates back to 2024; there is no maximum date range per request or pagination limit. A shorter date range may be more convenient when processing large responses.

## Response handling

A successful response containing records is a JSON array. Check the payload's structure as well as the HTTP status: a no-match response is an HTTP 200 response with a JSON object containing `error: "No Record Found"` and `success: false`. Treat that object as an empty result for application processing, while preserving the original response if needed for diagnostics.

For other errors, reject unexpected formats and non-successful HTTP responses. The examples deliberately do not log full error objects or authenticated request URLs. Contact support if an issue persists. Do not silently treat every error as no data.

## Validity dates and text

The API reports times in UTC. Values such as `2026-01-15t09:00:00` do not contain a timezone offset; normalize the separator and specify UTC before comparing them. The Node.js example includes a helper that deliberately returns no match for an unrecognized or missing date. Handle exceptional validity values separately rather than assume a notice is inactive.

A notice may be relevant within the overall validity window without applying throughout that window. Scheduled activity, replacement, cancellation and other details in the original notice can affect interpretation. Do not treat the helper as a determination of operational status.

The `condition` field includes full NOTAM text, with line breaks replaced by spaces to preserve separation between fields and words. Preserve that text where useful for review; do not assume it is a collection of independently normalized fields.

For flight operations, navigation or safety-critical decisions, use official or certified information and systems as required. The Aviation Edge API is offered for informational use under its [Terms and Conditions](https://aviation-edge.com/api-terms-of-service/).

## Developer tools

- Import [openapi.yaml](../openapi.yaml) into an OpenAPI-compatible tool, then configure the API key locally.
- Import the [Postman collection](../postman/NOTAM_API.postman_collection.json), set a private `API_KEY` variable to your own key, and select a request. Do not share or export real credential values.
- Use the [synthetic fixture](../examples/fixtures/synthetic-notams.json) for offline development. It contains invented data, not a real notice.

## Testing

The offline tests use only synthetic data and mocked HTTP responses:

```bash
python3 -m unittest discover -s tests -p 'test_*.py'
node --test tests/notams.test.js
```

These tests do not issue API calls or require an API key.
