<?php
// config.example.php — server-side MML API key configuration template.
//
// SETUP:
// 1. Get a free API key from Maanmittauslaitos (National Land Survey of Finland):
//    https://www.maanmittauslaitos.fi/rajapinnat/api-avaimen-ohje
// 2. Copy this file OUTSIDE your web root (e.g. /home/<user>/config.php,
//    one or two levels above public_html/) so the key can never be served as
//    plain text if PHP is ever disabled on the server.
// 3. Replace the placeholder value below with your real MML API key.
//
// Both key.php and search.php automatically look for config.php in:
//   - ../../config.php  (e.g. /home/<user>/config.php when deployed in public_html/terrain/)
//   - ../config.php     (e.g. /home/<user>/config.php when deployed in public_html/)
//   - ./config.php      (local/fallback only — avoid on public hosts)

define('MML_API_KEY', 'YOUR_MML_API_KEY_HERE');

return [
  'mml_api_key' => MML_API_KEY,
];
