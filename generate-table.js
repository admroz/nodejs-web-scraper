#!/usr/bin/env node

// Skrypt do generowania ładnej tabelki z wyników dla małżonki
const fs = require("fs")
const path = require("path")

const airports = require("./airports.json").airports
const SEPARATOR_WIDTH = 65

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
  const output = []

  output.push(`📊 ${tripName.toUpperCase()}`)
  output.push(`📁 ${files[0]}`)
  output.push("=".repeat(SEPARATOR_WIDTH))
  output.push("")

  // Wczytaj dane z CSV
  const content = fs.readFileSync(latestFile, "utf8")
  const lines = content.split("\n").filter((line) => line.trim())
  const headers = lines[0].split(";")

  // Pomiń nagłówek
  const dataLines = lines.slice(1)

  // Grupuj loty według daty i trasy
  const flights = {}

  dataLines.forEach((line) => {
    const parts = line.split(";")
    if (parts.length < 7) return

    const date = getCsvValue(headers, parts, "DEPARTURE DATE")
    const depTime = getCsvValue(headers, parts, "DEPARTURE TIME")
    const arrTime = getCsvValue(headers, parts, "ARRIVAL TIME")
    const origin = getCsvValue(headers, parts, "ORIGIN")
    const dest = getCsvValue(headers, parts, "DESTINATION")
    const airline = getCsvValue(headers, parts, "AIRLINE") || "Ryanair"
    const price = parseFloat(getCsvValue(headers, parts, "PRICE"))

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
      airline,
    })
  })

  // Wyświetl jako tabelkę
  const dates = Object.keys(flights).sort()

  dates.forEach((date) => {
    output.push(`📅 ${formatDate(date)}`)
    output.push("-".repeat(SEPARATOR_WIDTH))

    const routes = Object.keys(flights[date]).sort()

    routes.forEach((route) => {
      const routeFlights = flights[date][route]

      const origin = routeFlights[0].origin
      const dest = routeFlights[0].dest
      const originName = airports[origin]?.city || origin
      const destName = airports[dest]?.city || dest

      routeFlights
        .sort((a, b) => a.price - b.price)
        .slice(0, 3)
        .forEach((flight, index) => {
          output.push(`  ${originName.padEnd(16)} → ${destName.padEnd(16)} ${formatFlight(flight, index)}`)
        })
    })

    output.push("")
  })

  output.push("=".repeat(SEPARATOR_WIDTH))
  process.stdout.write(`${output.join("\r\n")}\r\n`)
}

function getCsvValue(headers, parts, header) {
  const index = headers.indexOf(header)
  return index === -1 ? "" : parts[index]
}

function formatDate(dateStr) {
  const date = new Date(dateStr + "T00:00:00")
  const days = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"]
  const dayName = days[date.getDay()]
  return `${dateStr} (${dayName})`
}

function formatFlight(flight, index) {
  const medals = ["🥇", "🥈", "🥉"]
  const times = [flight.depTime || "??:??", flight.arrTime || "??:??"].join("-")
  return `${medals[index] || ""}${flight.airline} ${times} ${flight.price.toFixed(0)}zł`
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
