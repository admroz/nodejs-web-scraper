// src/index.js
const { getFlightData, getFlightDataBatch, supportedAirlines, supportsBatch } = require("./scraper")
const fs = require("fs")
const path = require("path")
const cliProgress = require("cli-progress")
const createCsvWriter = require("csv-writer").createObjectCsvWriter
const yargs = require("yargs/yargs")
const { hideBin } = require("yargs/helpers")

const GBP_RATE = 5.03
const EUR_RATE = 4.55

const main = async () => {
  let records = []
  const argv = yargs(hideBin(process.argv)).argv

  // Wczytanie pliku konfiguracyjnego
  const configPath = path.join(__dirname, "..", "config.json")
  if (!fs.existsSync(configPath)) {
    console.error("Brak pliku config.json! Utwórz plik konfiguracyjny.")
    process.exit(1)
  }

  const config = JSON.parse(fs.readFileSync(configPath, "utf8"))
  const tripName = argv.trip || argv._[0]

  if (!tripName) {
    console.log("Dostępne konfiguracje:")
    Object.keys(config.trips).forEach((trip) => {
      console.log(`  - ${trip}`)
    })
    console.log("\nUżycie: node src/index.js --trip=<nazwa> lub node src/index.js <nazwa>")
    process.exit(0)
  }

  const tripConfig = config.trips[tripName]
  if (!tripConfig) {
    console.error(`Nie znaleziono konfiguracji dla: ${tripName}`)
    console.log("Dostępne konfiguracje:", Object.keys(config.trips).join(", "))
    process.exit(1)
  }

  const origins = tripConfig.origins
  const destinations = tripConfig.destinations
  const departureDates = getConfiguredDates(tripConfig, "departure")
  const arrivalDates = getConfiguredDates(tripConfig, "arrival")
  const numPassengers = tripConfig.numPassengers || 1
  const outputFolder = tripConfig.outputFolder
  const airlines = tripConfig.airlines || supportedAirlines
  const unsupportedAirlines = airlines.filter((airline) => !supportedAirlines.includes(airline))

  if (unsupportedAirlines.length > 0) {
    console.error(`Nieobsługiwane linie lotnicze: ${unsupportedAirlines.join(", ")}`)
    console.log("Dostępne linie:", supportedAirlines.join(", "))
    process.exit(1)
  }

  if (!fs.existsSync(outputFolder)) {
    fs.mkdirSync(outputFolder, { recursive: true })
  }

  const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/T/g, "-").slice(0, -5)
  const filePath = path.join(outputFolder, timestamp + ".csv")

  const csvWriter = createCsvWriter({
    path: filePath,
    fieldDelimiter: ";",
    header: [
      { id: "date", title: "DEPARTURE DATE" },
      { id: "departureTime", title: "DEPARTURE TIME" },
      { id: "arrivalTime", title: "ARRIVAL TIME" },
      { id: "origin", title: "ORIGIN" },
      { id: "destination", title: "DESTINATION" },
      { id: "airline", title: "AIRLINE" },
      { id: "price", title: "PRICE" },
      { id: "url", title: "URL" },
    ],
  })

  const flightRequests = buildFlightRequests(origins, destinations, departureDates, arrivalDates)
  const numChecks = airlines.length * flightRequests.length
  let progress = 0

  const bar = new cliProgress.SingleBar({}, cliProgress.Presets.shades_classic)
  bar.start(numChecks, 0)

  for (let airline of airlines) {
    if (supportsBatch(airline)) {
      records = await getFlightsBatch(airline, flightRequests, numPassengers, (increment) => {
        progress += increment
        bar.update(progress)
      })
      if (!(records === undefined)) {
        await csvWriter.writeRecords(records)
      }
    } else {
      for (let request of flightRequests) {
        records = await getFlight(airline, request.origin, request.destination, request.date, numPassengers)
        if (!(records === undefined)) {
          await csvWriter.writeRecords(records)
        }
        bar.update(++progress)
      }
    }
  }

  bar.stop()
}

function buildFlightRequests(origins, destinations, departureDates, arrivalDates) {
  const requests = []

  for (let date of departureDates) {
    for (let origin of origins) {
      for (let destination of destinations) {
        requests.push({ origin, destination, date })
      }
    }
  }

  for (let date of arrivalDates) {
    for (let origin of destinations) {
      for (let destination of origins) {
        requests.push({ origin, destination, date })
      }
    }
  }

  return requests
}

function getConfiguredDates(tripConfig, type) {
  const datesKey = `${type}Dates`
  const rangeKey = `${type}DateRange`

  if (Array.isArray(tripConfig[rangeKey])) {
    return expandDateRange(tripConfig[rangeKey], rangeKey)
  }

  if (Array.isArray(tripConfig[datesKey])) {
    return tripConfig[datesKey]
  }

  throw new Error(`Brak konfiguracji dat: ustaw ${rangeKey} albo ${datesKey}`)
}

function expandDateRange(range, rangeKey) {
  if (range.length !== 2) {
    throw new Error(`${rangeKey} musi mieć format ["YYYY-MM-DD", "YYYY-MM-DD"]`)
  }

  const [from, to] = range
  const fromDate = parseDate(from, rangeKey)
  const toDate = parseDate(to, rangeKey)

  if (fromDate > toDate) {
    throw new Error(`${rangeKey} ma datę początkową późniejszą niż końcową`)
  }

  const dates = []
  for (const date = new Date(fromDate); date <= toDate; date.setUTCDate(date.getUTCDate() + 1)) {
    dates.push(date.toISOString().slice(0, 10))
  }

  return dates
}

function parseDate(value, rangeKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    throw new Error(`${rangeKey} zawiera nieprawidłową datę: ${value}`)
  }

  const date = new Date(`${value}T00:00:00Z`)

  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`${rangeKey} zawiera nieprawidłową datę: ${value}`)
  }

  return date
}

async function getFlight(airline, origin, destination, date, numPassengers) {
  try {
    const flightData = await getFlightData(airline, origin, destination, date, numPassengers)
    return createRecords(airline, flightData)
  } catch (error) {
    console.error(`Error fetching ${airline} flight data for ${origin}-${destination} ${date}:`, error.message || error)
  }
}

async function getFlightsBatch(airline, requests, numPassengers, onProgress) {
  try {
    const flightDataBatch = await getFlightDataBatch(airline, requests, numPassengers, { onProgress })
    return flightDataBatch.flatMap((flightData) => createRecords(airline, flightData) || [])
  } catch (error) {
    console.error(`Error fetching ${airline} flight data batch:`, error.message || error)
  }
}

function createRecords(airline, flightData) {
  const flights = flightData.flights || []

  if (flights.length === 0) {
    return
  }

  const records = []

  for (let flight of flights) {
    const price = normalizePrice(flight.price, flight.currencyCode)

    if (!Number.isFinite(price)) {
      continue
    }

    records.push({
      date: flight.date,
      departureTime: flight.departureTime,
      arrivalTime: flight.arrivalTime,
      origin: flight.origin,
      destination: flight.destination,
      airline: flight.airline || flightData.airline || airline,
      price: price.toFixed(2),
      url: flight.url || flightData.url,
    })
  }

  return records
}

function normalizePrice(price, currencyCode) {
  if (typeof price === "number") {
    return convertCurrency(price, currencyCode)
  }

  if (price === null || price === undefined) {
    return Number.NaN
  }

  const priceText = String(price).trim()
  let normalizedPrice = priceText
  let detectedCurrencyCode = currencyCode

  if (priceText.endsWith(" zł")) {
    normalizedPrice = priceText.slice(0, -3)
    detectedCurrencyCode = detectedCurrencyCode || "PLN"
  } else if (priceText.endsWith(" £")) {
    normalizedPrice = priceText.slice(0, -2)
    detectedCurrencyCode = detectedCurrencyCode || "GBP"
  } else if (priceText.endsWith(" €")) {
    normalizedPrice = priceText.slice(0, -2)
    detectedCurrencyCode = detectedCurrencyCode || "EUR"
  }

  normalizedPrice = normalizedPrice.replace(",", ".").replace(/\s/g, "")
  return convertCurrency(Number.parseFloat(normalizedPrice), detectedCurrencyCode)
}

function convertCurrency(price, currencyCode) {
  if (!Number.isFinite(price)) {
    return Number.NaN
  }

  if (currencyCode === "GBP") {
    return price * GBP_RATE
  }

  if (currencyCode === "EUR") {
    return price * EUR_RATE
  }

  return price
}

main()
