<?php
// se-config.php — server-side configuration for the Swedish (-se) pages.
// Keys/tokens NEVER go to the client (same pattern as config.php for the
// Finnish pages). Upload OUTSIDE the web root or keep here — this file
// only defines constants and is never requested directly by the client.
//
// TODO (accounts to order, all free of charge):
//  1. Lantmateriet: create an account at opendata.lantmateriet.se and
//     order access to "Markhojdmodell nedladdning" and "Topografisk
//     vektordata" in the GeoTorget portal (geotorget.lantmateriet.se).
//     Put the issued API token below.
//  2. Skogsstyrelsen: order a user account for their REST/WMS geodata
//     services (Skogliga grunddata) via the form on
//     skogsstyrelsen.se/skogligagrunddata. Put the credentials below.
//
// Nothing below is secret-secret, but keeping it server-side means the
// client never carries credentials and CORS stays a non-issue.

// Lantmateriet open-data API token (GeoTorget / opendata.lantmateriet.se)
define('LM_TOKEN', 'TODO_LANTMATERIET_TOKEN');

// Lantmateriet service base URLs (confirm in the GeoTorget documentation
// once the account is approved — endpoints may be delivered per-product):
define('LM_DEM_BASE',  'https://api.lantmateriet.se/TODO/markhojdmodell/v1'); // 1 m grid
define('LM_FEAT_BASE',  'https://api.lantmateriet.se/TODO/topografiskvektordata/v1');

// Skogsstyrelsen Skogliga grunddata REST service
define('SKOG_USER', 'TODO_SKOGSSTYRELSEN_USER');
define('SKOG_PASS', 'TODO_SKOGSSTYRELSEN_PASS');
define('SKOG_BASE', 'https://geodata.skogsstyrelsen.se/TODO/skogliggrunddata');

// Nominatim (se-search.php) — identify your site here:
define('NOMINATIM_EMAIL', 'you@example.com');
define('NOMINATIM_URL', 'https://nominatim.openstreetmap.org/search');
