#!/usr/bin/env node

const fs = require("fs")
const path = require("path")

function usage() {
  console.error("Użycie: node enumerate-options.js <plik.csv> [--limit=N]")
}

function parseArgs(args) {
  const csvPath = args.find((arg) => !arg.startsWith("--"))
  const limitArg = args.find((arg) => arg.startsWith("--limit="))
  const limit = limitArg ? Number.parseInt(limitArg.split("=")[1], 10) : null

  if (!csvPath || (limit !== null && (!Number.isInteger(limit) || limit < 1))) {
    usage()
    process.exit(1)
  }

  return { csvPath, limit }
}

function parseDelimitedLine(line, delimiter = ";") {
  const values = []
  let value = ""
  let quoted = false

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]

    if (character === "\"") {
      if (quoted && line[index + 1] === "\"") {
        value += "\""
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (character === delimiter && !quoted) {
      values.push(value)
      value = ""
    } else {
      value += character
    }
  }

  values.push(value)
  return values
}

function parseCsv(content) {
  const lines = content.split(/\r?\n/).filter((line) => line.trim())
  if (lines.length < 2) return []

  const headers = parseDelimitedLine(lines[0])
  return lines.slice(1).map((line) => {
    const values = parseDelimitedLine(line)
    return Object.fromEntries(headers.map((header, index) => [header, values[index] || ""]))
  })
}

function loadPolishAirports(csvPath) {
  const candidates = [
    path.join(process.cwd(), "airports.json"),
    path.resolve(path.dirname(csvPath), "..", "..", "airports.json"),
  ]
  const airportsPath = candidates.find((candidate) => fs.existsSync(candidate))

  if (!airportsPath) {
    throw new Error("Nie znaleziono airports.json; uruchom skrypt z katalogu głównego repozytorium")
  }

  const airports = JSON.parse(fs.readFileSync(airportsPath, "utf8")).airports
  return new Set(
    Object.entries(airports)
      .filter(([, airport]) => airport.country === "Polska")
      .map(([code]) => code),
  )
}

function normalizeFlight(row) {
  const price = Number.parseFloat(String(row.PRICE).replace(",", "."))
  return {
    date: row["DEPARTURE DATE"],
    departureTime: row["DEPARTURE TIME"] || null,
    arrivalTime: row["ARRIVAL TIME"] || null,
    origin: row.ORIGIN,
    destination: row.DESTINATION,
    airline: row.AIRLINE || null,
    price: Number.isFinite(price) ? price : null,
    url: row.URL || null,
  }
}

function compareOptions(left, right) {
  if (left.ticketPrice === null) return 1
  if (right.ticketPrice === null) return -1
  return left.ticketPrice - right.ticketPrice
}

function main() {
  const { csvPath, limit } = parseArgs(process.argv.slice(2))
  const absoluteCsvPath = path.resolve(csvPath)
  const rows = parseCsv(fs.readFileSync(absoluteCsvPath, "utf8")).map(normalizeFlight)
  const polishAirports = loadPolishAirports(absoluteCsvPath)

  const outbound = rows.filter(
    (flight) => polishAirports.has(flight.origin) && !polishAirports.has(flight.destination),
  )
  const inbound = rows.filter(
    (flight) => !polishAirports.has(flight.origin) && polishAirports.has(flight.destination),
  )
  const options = []

  for (const departure of outbound) {
    for (const arrival of inbound) {
      if (arrival.destination !== departure.origin || arrival.date <= departure.date) continue

      const prices = [departure.price, arrival.price]
      options.push({
        airport: departure.origin,
        outbound: departure,
        inbound: arrival,
        openJaw: departure.destination !== arrival.origin,
        ticketPricePerPerson: prices.every(Number.isFinite)
          ? Math.round((prices[0] + prices[1]) * 100) / 100
          : null,
        missingTimes: [
          !departure.departureTime && "outbound departure",
          !departure.arrivalTime && "outbound arrival",
          !arrival.departureTime && "inbound departure",
          !arrival.arrivalTime && "inbound arrival",
        ].filter(Boolean),
      })
    }
  }

  options.sort(compareOptions)
  const selectedOptions = limit === null ? options : options.slice(0, limit)

  process.stdout.write(
    `${JSON.stringify(
      {
        source: absoluteCsvPath,
        flightCount: rows.length,
        feasibleOptionCount: options.length,
        returnedOptionCount: selectedOptions.length,
        options: selectedOptions,
      },
      null,
      2,
    )}\n`,
  )
}

main()
