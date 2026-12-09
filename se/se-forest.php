<?php
// se-forest.php — forest stands proxy for the Swedish (-se) pages.
// The client sends a WFS-GetFeature-style request (identical shape to the
// Finnish Metsakeskus one so the viewer code is unchanged):
//   se-forest.php?service=WFS&version=2.0.0&request=GetFeature
//     &typeNames=v1:stand&bbox=e0,n0,e1,n1,urn:ogc:def:crs:EPSG::3006
//     &outputFormat=application/json
// and expects GeoJSON stand polygons in EPSG:3006 whose PROPERTIES use
// these names (the client reads them directly):
//   MAINGROUP      1 = forest land (filter: only 1 is rendered as trees)
//   MEANHEIGHT     mean height, m   -> drives tree model size
//   MAINTREESPECIES 1 pine, 2 spruce, 3 broadleaf
//   AREA           hectares         -> shown in the stand info window
//   STEMCOUNT      stems per ha     -> drives tree density
//   STANDNUMBER(+EXTENSION)        -> stand id label
//
// TODO: skeleton. Skogsstyrelsen Skogliga grunddata attributes map like:
//   medelhojd (mean height)        -> MEANHEIGHT
//   volym (volume)                 -> (optional, could derive density)
//   tradslagsfordelning / huvudtradslag -> MAINTREESPECIES (tall=1 pine,
//     gran=2 spruce, lovtrad=3 broadleaf — VERIFY exact codes)
//   areal (ha)                     -> AREA
//   gd              -> MAINGROUP (skogsmark = 1; verify code values)
//  1. Authenticate with SKOG_USER / SKOG_PASS (Skogsstyrelsen account).
//  2. Query the Skogliga grunddata service for stand polygons in the
//     bbox (EPSG:3006), GeoJSON out.
//  3. Rename the attributes to the Finnish names above and return.
require 'se-config.php';

header('Content-Type: text/plain; charset=utf-8');
http_response_code(501);
echo "se-forest.php: not configured yet. Order Skogsstyrelsen geodata "
   . "account (free) at skogsstyrelsen.se/skogligagrunddata, fill in the "
   . "SKOG_* constants, then implement the fetch + attribute mapping "
   . "listed in this file.";
