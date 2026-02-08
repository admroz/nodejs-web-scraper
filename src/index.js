// src/index.js
const { getFlightData } = require("./scraper")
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
  const departureDates = tripConfig.departureDates
  const arrivalDates = tripConfig.arrivalDates
  const numPassangers = tripConfig.numPassengers || 1
  const outputFolder = tripConfig.outputFolder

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
      { id: "price", title: "PRICE" },
      { id: "url", title: "URL" },
    ],
  })

  const numChecks = departureDates.length * origins.length * destinations.length + arrivalDates.length * destinations.length * origins.length
  let progress = 0

  const bar = new cliProgress.SingleBar({}, cliProgress.Presets.shades_classic)
  bar.start(numChecks, 0)

  for (let date of departureDates) {
    for (let origin of origins) {
      for (let destination of destinations) {
        records = await getFlight(origin, destination, date, numPassangers)
        if (!(records === undefined)) {
          csvWriter.writeRecords(records)
        }
        bar.update(++progress)
      }
    }
  }

  for (let date of arrivalDates) {
    for (let origin of destinations) {
      for (let destination of origins) {
        records = await getFlight(origin, destination, date, numPassangers)
        if (!(records === undefined)) {
          csvWriter.writeRecords(records)
        }
        bar.update(++progress)
      }
    }
  }

  bar.stop()
}

async function getFlight(origin, destination, date, numPassangers) {
  try {
    const flightData = await getFlightData(origin, destination, date, numPassangers)
    const numFlights = flightData.prices.length
    let price = ""
    const records = []

    if (numFlights === 0) {
      return
    }

    for (let i = 0; i < numFlights; i++) {
      price = flightData.prices[i]
      if (price.endsWith(" zł")) {
        price = price.slice(0, -3)
        price = price.replace(",", ".").replace(" ", "")
        price = Number.parseFloat(price)
      } else if (price.endsWith(" £")) {
        price = price.slice(0, -2)
        price = price.replace(",", ".").replace(" ", "")
        price = Number.parseFloat(price)
        price = price * GBP_RATE
      } else if (price.endsWith(" €")) {
        price = price.slice(0, -2)
        price = price.replace(",", ".").replace(" ", "")
        price = Number.parseFloat(price)
        price = price * EUR_RATE
      } else {
        price = price.replace(",", ".").replace(" ", "")
        price = Number.parseFloat(price)
      }

      records.push({
        date: date,
        departureTime: flightData.times[i * 2],
        arrivalTime: flightData.times[i * 2 + 1],
        origin: origin,
        destination: destination,
        price: price.toFixed(2),
        url: flightData.url,
      })
      // console.log(`${date} ${origin} ${destination} ${flightData.times[i * 2]} ${flightData.times[i * 2 + 1]} ${flightData.prices[i]}`)
    }

    return records
  } catch (error) {
    console.error("Error fetching flight data:", error)
  }
}

main()
