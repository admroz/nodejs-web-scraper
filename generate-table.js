#!/usr/bin/env node

// Skrypt do generowania ładnej tabelki z wyników dla małżonki
const fs = require("fs")
const path = require("path")

const airports = require("./airports.json").airports

function formatTable(tripName, csvFolder) {
  // Sprawdź czy folder istnieje
  if (!fs.existsSync(csvFolder)) {
    console.error(`❌ Folder ${csvFolder} nie istnieje!`)
    return
  }

  // Znajdź najnowszy plik CSV
  const files = fs.readdirSync(csvFolder).filter((f) => f.endsWith(".csv")).sort().reverse()

  if (files.length === 0) {
    console.error(`❌ Brak plików CSV w folderze ${csvFolder}`)
    return
  }

  const latestFile = path.join(csvFolder, files[0])
  console.log(`\n📊 ${tripName.toUpperCase()}`)
  console.log(`📁 ${files[0]}`)
  console.log(`${"=".repeat(75)}\n`)

  // Wczytaj dane z CSV
  const content = fs.readFileSync(latestFile, "utf8")
  const lines = content.split("\n").filter((line) => line.trim())

  // Pomiń nagłówek
  const dataLines = lines.slice(1)

  // Grupuj loty według daty i trasy
  const flights = {}

  dataLines.forEach((line) => {
    const parts = line.split(";")
    if (parts.length < 7) return

    const date = parts[0]
    const depTime = parts[1]
    const arrTime = parts[2]
    const origin = parts[3]
    const dest = parts[4]
    const price = parseFloat(parts[5])

    const route = `${origin} → ${dest}`

    if (!flights[date]) {
      flights[date] = {}
    }
    if (!flights[date][route]) {
      flights[date][route] = []
    }

    flights[date][route].push({
      depTime,
      arrTime,
      price,
      origin,
      dest,
    })
  })

  // Wyświetl jako tabelkę
  const dates = Object.keys(flights).sort()

  dates.forEach((date) => {
    console.log(`\n📅 ${formatDate(date)}`)
    console.log(`${"-".repeat(75)}`)

    const routes = Object.keys(flights[date]).sort()

    routes.forEach((route) => {
      const routeFlights = flights[date][route].sort((a, b) => a.price - b.price)

      const origin = routeFlights[0].origin
      const dest = routeFlights[0].dest
      const originName = airports[origin]?.city || origin
      const destName = airports[dest]?.city || dest

      // Najlepsze 3 oferty w jednej linii
      const top3 = routeFlights.slice(0, 3)
      const flightStr = top3
        .map((f, idx) => {
          const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉"
          return `${medal}${f.depTime}-${f.arrTime} ${f.price.toFixed(0)}zł`
        })
        .join("  ")

      console.log(`  ${originName.padEnd(16)} → ${destName.padEnd(16)} ${flightStr}`)
    })
  })

  console.log(`\n${"=".repeat(75)}\n`)
}

function formatDate(dateStr) {
  const date = new Date(dateStr + "T00:00:00")
  const days = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"]
  const dayName = days[date.getDay()]
  return `${dateStr} (${dayName})`
}

// Główna funkcja
function main() {
  const args = process.argv.slice(2)

  if (args.length === 0) {
    console.log("Użycie: node generate-table.js <nazwa-konfiguracji>")
    console.log("\nLub użyj skryptu: ./table.sh <nazwa-konfiguracji>")
    console.log("\nPrzykład: ./table.sh sardynia-sierpien-2026")
    process.exit(0)
  }

  const tripName = args[0]

  // Wczytaj konfigurację
  const configPath = path.join(__dirname, "config.json")
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"))

  const tripConfig = config.trips[tripName]
  if (!tripConfig) {
    console.error(`❌ Nie znaleziono konfiguracji dla: ${tripName}`)
    console.log("Dostępne konfiguracje:", Object.keys(config.trips).join(", "))
    process.exit(1)
  }

  formatTable(tripName, tripConfig.outputFolder)
}

main()
