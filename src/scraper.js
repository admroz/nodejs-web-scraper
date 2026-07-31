const ryanair = require("./providers/ryanair")
const wizzair = require("./providers/wizzair")

const providers = {
  ryanair,
  wizzair,
}

async function getFlightData(airline, origin, destination, date, numPassengers) {
  const provider = providers[airline]

  if (!provider) {
    throw new Error(`Unsupported airline: ${airline}`)
  }

  return provider.getFlightData(origin, destination, date, numPassengers)
}

async function getFlightDataBatch(airline, requests, numPassengers, options = {}) {
  const provider = providers[airline]

  if (!provider) {
    throw new Error(`Unsupported airline: ${airline}`)
  }

  if (provider.getFlightDataBatch) {
    return provider.getFlightDataBatch(requests, numPassengers, options)
  }

  const results = []
  for (const request of requests) {
    results.push(await provider.getFlightData(request.origin, request.destination, request.date, numPassengers))
  }

  return results
}

function supportsBatch(airline) {
  return Boolean(providers[airline]?.getFlightDataBatch)
}

module.exports = {
  getFlightData,
  getFlightDataBatch,
  supportedAirlines: Object.keys(providers),
  supportsBatch,
}
