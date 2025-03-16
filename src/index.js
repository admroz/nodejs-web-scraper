// src/index.js
const { getFlightData } = require("./scraper")
const cliProgress = require("cli-progress")
const createCsvWriter = require("csv-writer").createObjectCsvWriter

const main = async () => {
  let records = []
  const origins = ["GDN", "POZ", "BZG"]
  const destinations = ["STN", "LTN"]
  const departureDates = ["2025-04-30", "2025-05-01", "2025-05-02"]
  // const departureDates = ["2025-06-05", "2025-06-06"]
  // const departureDates = ["2025-04-17", "2025-04-18", "2025-04-19"]
  const arrivalDates = ["2025-05-03", "2025-05-04"]
  // const arrivalDates = ["2025-06-08", "2025-06-09"]
  // const arrivalDates = ["2025-04-21", "2025-04-22"]
  const numPassangers = 1

  const csvFilePrefix = "londyn-majowka-2025-"
  const csvFileFolder = "output/"
  const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/T/g, "-").slice(0, -5)

  const csvWriter = createCsvWriter({
    path: csvFileFolder + csvFilePrefix + timestamp + ".csv",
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
        price = price * 5.03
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
