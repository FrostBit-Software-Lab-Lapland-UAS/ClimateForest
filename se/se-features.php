<?php
// se-features.php — base-map features proxy for the Swedish (-se) pages.
// The client calls (same OGC-API-Features-style query as the Finnish one):
//   se-features.php/collections/{collection}/items
//     ?limit=500&bbox=e0,n0,e1,n1&bbox-crs=...EPSG/0/3006&crs=...3006
// and expects GeoJSON in EPSG:3006.
//
// Collection name mapping (client -> Lantmateriet Topografisk vektordata):
//   jarvi        -> Vattenyta  (lakes / inland water)
//   meri         -> Vattenyta  (sea — same layer, coastal polygons)
//   virtavesialue-> Vattendrag / vattenytor (river areas)
//   virtavesikapea -> Vattendrag (river centre lines)
//   tieviiva     -> Vag/centralt vagnat (roads, line geometry)
//   rakennus     -> Byggnad (buildings; property "kerrosluku" = storeys
//                   is READ BY THE CLIENT — map the Swedish storey count
//                   attribute onto properties.kerrosluku, or omit it and
//                   the client falls back to a single-level ~5 m block)
//
// TODO: skeleton. After the Lantmateriet account is approved:
//  1. Resolve the {collection} via the table above.
//  2. Query the Topografisk vektordata API (ArcGIS-style or OGC, as
//     delivered) with the bbox + token, requesting GeoJSON, EPSG:3006.
//  3. Return the response verbatim (same feature geometry/parsing as
//     the Finnish features API).
// Property mapping notes:
//   - water polygons: geometry only is enough (client derives levels
//     from the DEM).
//   - roads: the client reads optional width fields; geometry alone works.
//   - buildings: geometry alone works; kerrosluku improves the 3D model.
require 'se-config.php';

header('Content-Type: text/plain; charset=utf-8');
http_response_code(501);
echo "se-features.php: not configured yet. Order Topografisk vektordata "
   . "access (free) at geotorget.lantmateriet.se, fill in LM_FEAT_BASE, "
   . "then implement the collection mapping listed in this file.";
