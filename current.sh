#!/usr/bin/bash

# Londyn
node src/index.js --csvSubfolder=londyn-majowka-2025 --origins=GDN,POZ,BZG --destinations=STN,LTN --departureDates=2025-04-30,2025-05-01,2025-05-02 --arrivalDates=2025-05-03,2025-05-04

# Apulia
node src/index.js --csvSubfolder=apulia-wrzesień-2025 --origins=GDN,POZ,WMI --destinations=BRI,BDS --departureDates=2025-09-20,2025-09-21,2025-09-22,2025-09-23 --arrivalDates=2025-09-25,2025-09-26,2025-09-27,2025-09-28

# Bergamo
# node src/index.js --csvSubfolder=bergamo-wielkanoc-2025 --origins=GDN,POZ,WMI --destinations=BGY --departureDates=2025-04-18,2025-04-19 --arrivalDates=2025-04-21,2025-04-22

# Toskania (Piza, Florencja)
# node src/index.js --csvSubfolder=toskania-wielkanoc-2025 --origins=GDN,POZ,WMI --destinations=PSA,FLR --departureDates=2025-04-18,2025-04-19 --arrivalDates=2025-04-21,2025-04-22

# Malta
# node src/index.js --csvSubfolder=malta-wielkanoc-2025 --origins=GDN,POZ,WMI --destinations=MLA --departureDates=2025-04-18,2025-04-19 --arrivalDates=2025-04-21,2025-04-22

