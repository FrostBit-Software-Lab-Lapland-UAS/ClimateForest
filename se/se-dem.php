<?php
// se-dem.php — DEM proxy for the Swedish (-se) pages.
// The client sends a WCS-GetCoverage-style request (kept identical to the
// Finnish MML client so the viewer code is unchanged):
//   se-dem.php?service=WCS&version=2.0.1&request=GetCoverage
//     &CoverageID=korkeusmalli_2m&SUBSET=E(e0,e1)&SUBSET=N(n0,n1)
//     &format=image/tiff&geotiff:compression=LZW&api-key=...
// and expects a GeoTIFF (SWEREF99 TM, EPSG:3006, metres, 1 or 2 m grid)
// covering exactly [e0,e1] x [n0,n1] — 500 m cells.
//
// TODO: this is a skeleton. Once the Lantmateriet account is approved:
//  1. Use the Markhojdmodell nedladdning API / GeoTorget STAC to fetch
//     the 1 m height model tiles that cover the requested box (the box
//     is in EPSG:3006; convert only if the service speaks another CRS).
//  2. Crop/assemble to the exact requested extent and return as GeoTIFF
//     (GDAL "gdal_translate -projwin" via exec(), or a pure-PHP tile
//     stitcher if GDAL is unavailable on the web host).
// Until configured, return a clear error the client shows as a message.
require 'se-config.php';

header('Content-Type: text/plain; charset=utf-8');
http_response_code(501);
echo "se-dem.php: not configured yet. Order Lantmateriet Markhojdmodell "
   . "access (free) at geotorget.lantmateriet.se, then fill in LM_TOKEN / "
   . "LM_DEM_BASE in se-config.php and implement the fetch+crop here. "
   . "Requested box: E("
   . ($_GET['SUBSET_E0'] ?? '?') . ")";
