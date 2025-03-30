#!/usr/bin/bash

echo "2025-04-18 POZ 06:20 -> BGY 08:10"
grep "2025-04-18;06:20;08:10;POZ;BGY;" output/bergamo-wielkanoc-2025/*.csv | awk -F'[./:;]' '{print $3, $12}'

echo ""

echo "2025-04-22 POZ 18:10 -> BGY 19:55"
grep "2025-04-22;18:10;19:55;BGY;POZ;" output/bergamo-wielkanoc-2025/*.csv | awk -F'[./:;]' '{print $3, $12}'
