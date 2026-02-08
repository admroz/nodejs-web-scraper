#!/usr/bin/bash

# Prosty skrypt do uruchamiania scrapera z konfiguracją
# Użycie: ./run.sh <nazwa-konfiguracji>
# Przykład: ./run.sh londyn-majowka-2025

if [ -z "$1" ]; then
  echo "Użycie: ./run.sh <nazwa-konfiguracji>"
  echo ""
  node src/index.js
  exit 1
fi

node src/index.js --trip="$1"
