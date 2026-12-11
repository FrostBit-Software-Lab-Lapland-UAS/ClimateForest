<?php
// search.php — Finnish place-name geocoding proxy for index.html, stand.html,
// and map.html using the MML (National Land Survey of Finland) Geocoding API v2.
//
// Client call: search.php?text=Rovaniemi
// Returns a Pelias GeoJSON FeatureCollection with geometry.coordinates [lon, lat]
// and properties.label (or name/municipality).
//
// Keep config.php OUTSIDE the web root (see config.example.php).

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$q = isset($_GET['text']) ? trim((string) $_GET['text']) : '';
$qLen = function_exists('mb_strlen') ? mb_strlen($q, 'UTF-8') : strlen($q);
if ($q === '' || $qLen < 2) {
  echo '{"type":"FeatureCollection","features":[]}';
  exit;
}

$cfgPaths = [
  __DIR__ . '/../../config.php',
  __DIR__ . '/../config.php',
  __DIR__ . '/config.php',
];

$cfg = null;
foreach ($cfgPaths as $path) {
  if (is_file($path) && is_readable($path)) {
    $cfg = require $path;
    break;
  }
}

$key = '';
if (defined('MML_API_KEY') && is_string(MML_API_KEY)) {
  $key = trim(MML_API_KEY);
} elseif (is_array($cfg) && isset($cfg['mml_api_key']) && is_string($cfg['mml_api_key'])) {
  $key = trim($cfg['mml_api_key']);
}

if ($key === '' || $key === 'YOUR_MML_API_KEY_HERE') {
  http_response_code(503);
  echo json_encode(['error' => 'MML API key not configured in config.php']);
  exit;
}

$base = 'https://avoin-paikkatieto.maanmittauslaitos.fi/geocoding/v2/pelias/search';
$params = http_build_query([
  'text'    => $q,
  'size'    => 8,
  'lang'    => 'fi',
  'sources' => 'geographic-names,addresses,interpolated-road-addresses',
]);

function fetch_mml(string $url, ?string $basicUser = null): array {
  if (function_exists('curl_init')) {
    $ch = curl_init($url);
    $opts = [
      CURLOPT_RETURNTRANSFER => true,
      CURLOPT_FOLLOWLOCATION => true,
      CURLOPT_TIMEOUT        => 12,
      CURLOPT_HTTPHEADER     => ['Accept: application/geo+json, application/json'],
    ];
    if ($basicUser !== null) {
      $opts[CURLOPT_HTTPAUTH] = CURLAUTH_BASIC;
      $opts[CURLOPT_USERPWD]  = $basicUser . ':';
    }
    curl_setopt_array($ch, $opts);
    $body = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return [$code, is_string($body) ? $body : ''];
  }

  $headers = "Accept: application/geo+json, application/json\r\n";
  if ($basicUser !== null) {
    $headers .= 'Authorization: Basic ' . base64_encode($basicUser . ':') . "\r\n";
  }
  $ctx = stream_context_create(['http' => [
    'header'        => $headers,
    'timeout'       => 12,
    'ignore_errors' => true,
  ]]);
  $body = @file_get_contents($url, false, $ctx);
  $code = 0;
  if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
    $code = (int) $m[1];
  }
  return [$code, is_string($body) ? $body : ''];
}

// Try MML query-parameter auth first, then HTTP Basic auth fallback
[$code, $body] = fetch_mml($base . '?' . $params . '&api-key=' . urlencode($key));
if ($code !== 200 || $body === '') {
  [$code, $body] = fetch_mml($base . '?' . $params, $key);
}

if ($code !== 200 || $body === '') {
  http_response_code(502);
  echo json_encode(['error' => 'MML geocoding service unavailable (HTTP ' . $code . ')']);
  exit;
}

echo $body;
