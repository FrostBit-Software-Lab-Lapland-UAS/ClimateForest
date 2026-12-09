<?php
// se-search.php — place-name search proxy for the Swedish (-se) pages.
// Client call: se-search.php?text=Kiruna
// Returns GeoJSON FeatureCollection with features[].properties.label and
// geometry.coordinates [lon, lat] — the same shape the client expects.
//
// Source: OpenStreetMap Nominatim (open, no key) restricted to Sweden.
// NOTE Nominatim usage policy: max 1 req/s, identify yourself. If traffic
// grows, swap this for the Lantmateriet ortnamn soktjanst (account-based)
// by replacing the URL + parsing below.
require 'se-config.php';

header('Content-Type: application/json; charset=utf-8');
$q = isset($_GET['text']) ? trim($_GET['text']) : '';
if ($q === '' || strlen($q) < 2) { echo '{"features":[]}'; exit; }

$url = NOMINATIM_URL
  . '?format=geojson&limit=8&countrycodes=se&addressdetails=1'
  . '&q=' . urlencode($q);

$ctx = stream_context_create(['http' => [
  'header' => "User-Agent: terrain-viewer (" . NOMINATIM_EMAIL . ")\r\n"
            . "Accept: application/json\r\n",
  'timeout' => 15,
]]);
$raw = @file_get_contents($url, false, $ctx);
if ($raw === false) {
  http_response_code(502);
  echo '{"error":"search backend unreachable"}';
  exit;
}
$j = json_decode($raw, true);
if (!is_array($j)) { echo '{"features":[]}'; exit; }

// Nominatim geojson -> the label format the client understands.
$feats = [];
foreach ($j as $f) {
  if (!isset($f['geometry']['coordinates'])) continue;
  $p = $f['properties'] ?? [];
  $feats[] = [
    'type' => 'Feature',
    'geometry' => ['type' => 'Point', 'coordinates' => $f['geometry']['coordinates']],
    'properties' => ['label' => $p['display_name'] ?? ($p['name'] ?? 'Place')],
  ];
}
echo json_encode(['type' => 'FeatureCollection', 'features' => $feats]);
