#!/usr/bin/bash

# Skrypt do generowania ładnej tabelki z wyników
# Użycie: ./table.sh <nazwa-konfiguracji>
# Przykład: ./table.sh sardynia-sierpien-2026

if [ -z "$1" ]; then
  echo "Użycie: ./table.sh <nazwa-konfiguracji>"
  echo ""
  node generate-table.js
  exit 1
fi

node generate-table.js "$1"
