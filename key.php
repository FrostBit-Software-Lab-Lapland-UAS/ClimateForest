<?php
// key.php — serves the MML (National Land Survey of Finland) API key from
// server-side config.php to index.html, stand.html, and map.html.
//
// Keep config.php OUTSIDE the web root (see config.example.php).
// For split hosting (e.g. GitHub Pages + external PHP host), configure
// Access-Control-Allow-Origin in .htaccess for your frontend origin.

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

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

echo json_encode(['mml_api_key' => $key]);
