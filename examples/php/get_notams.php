<?php
// SPDX-License-Identifier: MIT
// PHP 8.1+ with the cURL extension enabled.

function fail(string $message): never {
    fwrite(STDERR, $message . PHP_EOL);
    exit(1);
}

function validDate(string $value): bool {
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $value)) {
        return false;
    }
    $parts = explode('-', $value);
    return checkdate((int)$parts[1], (int)$parts[2], (int)$parts[0]);
}

if ($argc < 3 || $argc > 5) {
    fail('Usage: php get_notams.php <icao|iata|location> <code> [date_from] [date_to]');
}

$key = getenv('AVIATION_EDGE_API_KEY');
if (!$key || $key === 'API_KEY') {
    fail('Set AVIATION_EDGE_API_KEY to your own subscription key.');
}

$selector = $argv[1];
$code = $argv[2];
if (!in_array($selector, ['icao', 'iata', 'location'], true) || !preg_match('/^[a-z0-9]+$/iD', $code)) {
    fail('Provide one location selector and one code.');
}

$params = ['key' => $key, $selector => strtoupper($code)];
foreach ([3 => 'date_from', 4 => 'date_to'] as $index => $parameter) {
    if (isset($argv[$index])) {
        if (!validDate($argv[$index])) {
            fail('Dates must use a valid YYYY-MM-DD.');
        }
        $params[$parameter] = $argv[$index];
    }
}
if (isset($params['date_from'], $params['date_to']) && $params['date_from'] > $params['date_to']) {
    fail('date_from must not be later than date_to.');
}
if (!function_exists('curl_init')) {
    fail('Enable the PHP cURL extension.');
}

$url = 'https://aviation-edge.com/v2/public/notams?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
$curl = curl_init($url);
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ['Accept: application/json'],
    CURLOPT_TIMEOUT => 30,
    CURLOPT_CONNECTTIMEOUT => 10,
]);
$body = curl_exec($curl);
$status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
curl_close($curl);

if ($body === false) {
    fail('API request failed. Check connectivity and try again.');
}
if ($status < 200 || $status >= 300) {
    fail('API request failed (HTTP ' . $status . ').');
}
try {
    $payload = json_decode($body, false, 512, JSON_THROW_ON_ERROR);
} catch (JsonException $error) {
    fail('API returned an unexpected response format.');
}
if (is_object($payload) && ($payload->success ?? null) === false && ($payload->error ?? null) === 'No Record Found') {
    $payload = [];
}
if (!is_array($payload) || array_filter($payload, fn($item) => !is_object($item))) {
    fail('Unexpected API response. Check your request and subscription.');
}
echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . PHP_EOL;
