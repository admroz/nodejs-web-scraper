#!/usr/bin/bash

echo "2025-05-02 BZG 10:10 -> LTN 11:25"
grep "2025-05-02;10:10;11:25;BZG;LTN;" output/londyn-majowka-2025/*.csv | awk -F'[./:;]' '{print $3, $12}'

echo ""

echo "2025-05-04 STN 15:40 -> BZG 18:40"
grep "2025-05-04;15:40;18:40;STN;BZG;" output/londyn-majowka-2025/*.csv | awk -F'[./:;]' '{print $3, $12}'
