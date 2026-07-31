const AIRLINE = "Wizzair"
const WIZZAIR_URL = "https://www.wizzair.com/"
const FALLBACK_API_VERSION = "29.7.1"
const TIMETABLE_PATH = "/search/timetable"

const HEADERS = {
  accept: "application/json, text/plain, */*",
  "content-type": "application/json;charset=UTF-8",
  origin: "https://wizzair.com",
  referer: "https://wizzair.com/",
  "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
}

let apiBaseUrlPromise

async function getFlightData(origin, destination, date, numPassengers) {
  const results = await getFlightDataBatch([{ origin, destination, date }], numPassengers)
  return (
    results[0] || {
      airline: AIRLINE,
      url: buildBookingUrl(origin, destination, date, numPassengers),
      flights: [],
    }
  )
}

async function getFlightDataBatch(requests, numPassengers, options = {}) {
  const routeGroups = createRouteGroups(requests)
  const results = []

  for (const routeGroupsChunk of chunk(routeGroups, 2)) {
    try {
      results.push(...(await getFlightDataBatchChunk(routeGroupsChunk, numPassengers)))
    } catch (error) {
      console.error(`Wizzair API failed for ${formatRouteGroups(routeGroupsChunk)}:`, error.message || error)
      results.push(...routeGroupsChunk.flatMap((routeGroup) => routeGroup.requests.map((request) => createEmptyResult(request, numPassengers))))
    } finally {
      if (typeof options.onProgress === "function") {
        options.onProgress(routeGroupsChunk.reduce((count, routeGroup) => count + routeGroup.requests.length, 0))
      }
    }
  }

  return results
}

async function getFlightDataBatchChunk(routeGroups, numPassengers) {
  const payload = {
    flightList: routeGroups.map((routeGroup) => ({
      departureStation: routeGroup.origin,
      arrivalStation: routeGroup.destination,
      from: routeGroup.from,
      to: routeGroup.to,
    })),
    priceType: "regular",
    adultCount: numPassengers,
    childCount: 0,
    infantCount: 0,
  }

  const apiBaseUrl = await getApiBaseUrl()
  const response = await postWithRetry(`${apiBaseUrl}${TIMETABLE_PATH}`, payload)

  if (response.invalidSearch) {
    if (routeGroups.length === 1) {
      return routeGroups[0].requests.map((request) => createEmptyResult(request, numPassengers))
    }

    const results = []
    for (const routeGroup of routeGroups) {
      results.push(...(await getFlightDataBatchChunk([routeGroup], numPassengers)))
    }
    return results
  }

  return routeGroups.flatMap((routeGroup) =>
    routeGroup.requests.map((request) => ({
      airline: AIRLINE,
      url: buildBookingUrl(request.origin, request.destination, request.date, numPassengers),
      flights: parseFlights(response, request.origin, request.destination, request.date, numPassengers),
    })),
  )
}

function getApiBaseUrl() {
  if (!apiBaseUrlPromise) {
    apiBaseUrlPromise = resolveApiBaseUrl()
  }

  return apiBaseUrlPromise
}

async function resolveApiBaseUrl() {
  if (process.env.WIZZAIR_API_VERSION) {
    const apiBaseUrl = buildApiBaseUrl(process.env.WIZZAIR_API_VERSION)
    console.log(`Wizzair API: wymuszona wersja ${process.env.WIZZAIR_API_VERSION}`)
    return apiBaseUrl
  }

  try {
    const response = await fetch(WIZZAIR_URL, {
      headers: {
        accept: "text/html,application/xhtml+xml",
        "user-agent": HEADERS["user-agent"],
      },
    })

    if (!response.ok) {
      throw new Error(`strona Wizzair zwróciła HTTP ${response.status}`)
    }

    const html = await response.text()
    const apiBaseUrl = extractApiBaseUrl(html)
    console.log(`Wizzair API: wykryto ${getApiVersion(apiBaseUrl)}`)
    return apiBaseUrl
  } catch (error) {
    console.warn(`Nie udało się wykryć wersji Wizzair API (${error.message || error}); używam ${FALLBACK_API_VERSION}`)
    return buildApiBaseUrl(FALLBACK_API_VERSION)
  }
}

function extractApiBaseUrl(html) {
  const configMatch = html.match(/["']?apiUrl["']?\s*:\s*["'](https:\/\/be\.wizzair\.com\/[^"'\\]+\/Api)["']/)
  const fallbackMatch = html.match(/https:\/\/be\.wizzair\.com\/(\d+\.\d+\.\d+)\/Api/)
  const apiBaseUrl = configMatch?.[1] || fallbackMatch?.[0]

  if (!apiBaseUrl) {
    throw new Error("brak apiUrl w konfiguracji strony")
  }

  const url = new URL(apiBaseUrl)
  if (url.protocol !== "https:" || url.hostname !== "be.wizzair.com" || !/^\/\d+\.\d+\.\d+\/Api$/.test(url.pathname)) {
    throw new Error(`nieprawidłowy apiUrl: ${apiBaseUrl}`)
  }

  return apiBaseUrl
}

function buildApiBaseUrl(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`Nieprawidłowa wersja Wizzair API: ${version}`)
  }

  return `https://be.wizzair.com/${version}/Api`
}

function getApiVersion(apiBaseUrl) {
  return new URL(apiBaseUrl).pathname.split("/")[1]
}

async function postWithRetry(url, payload) {
  const delays = [0, 1000, 3000]
  let lastError

  for (const delay of delays) {
    if (delay > 0) {
      await sleep(delay)
    }

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: HEADERS,
        body: JSON.stringify(payload),
      })

      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(`Wizzair API returned HTTP ${response.status}`)
        continue
      }

      if (!response.ok) {
        const body = await response.text()

        if (response.status === 400 && isInvalidSearchResponse(body)) {
          return { invalidSearch: true }
        }

        throw new Error(`Wizzair API returned HTTP ${response.status}: ${body.slice(0, 300)}`)
      }

      return response.json()
    } catch (error) {
      lastError = error
    }
  }

  throw lastError
}

function isInvalidSearchResponse(body) {
  try {
    const response = JSON.parse(body)
    return asArray(response.validationCodes).some((code) => String(code).startsWith("Invalid"))
  } catch (error) {
    return false
  }
}

function createEmptyResult(request, numPassengers) {
  return {
    airline: AIRLINE,
    url: buildBookingUrl(request.origin, request.destination, request.date, numPassengers),
    flights: [],
  }
}

function parseFlights(response, origin, destination, requestedDate, numPassengers) {
  const flights = [...asArray(response.outboundFlights), ...asArray(response.returnFlights)]
  const bookingUrl = buildBookingUrl(origin, destination, requestedDate, numPassengers)

  return flights.flatMap((flight) => {
    const departureStation = flight.departureStation || flight.departureStationIata || origin
    const arrivalStation = flight.arrivalStation || flight.arrivalStationIata || destination

    if (departureStation !== origin || arrivalStation !== destination) {
      return []
    }

    return getDepartureValues(flight)
      .filter((departureValue) => getDatePart(departureValue) === requestedDate)
      .map((departureValue) => {
        const price = getPrice(flight)

        return {
          airline: AIRLINE,
          date: getDatePart(departureValue),
          departureTime: getTimePart(departureValue),
          arrivalTime: getTimePart(flight.arrivalDateTime || flight.arrivalDate || flight.sta),
          origin,
          destination,
          price: price.amount,
          currencyCode: price.currencyCode,
          url: bookingUrl,
        }
      })
      .filter((flight) => flight.price !== null && flight.price !== undefined)
  })
}

function getDepartureValues(flight) {
  if (Array.isArray(flight.departureDates)) {
    return flight.departureDates
  }

  if (Array.isArray(flight.departureDateTimes)) {
    return flight.departureDateTimes
  }

  return [flight.departureDateTime || flight.departureDate || flight.std || flight.date].filter(Boolean)
}

function getPrice(flight) {
  const price = pickPrice(flight)
  const amount = typeof price === "number" ? price : price.amount
  const currencyCode = typeof price === "object" ? price.currencyCode : flight.currencyCode

  return {
    amount,
    currencyCode,
  }
}

function pickPrice(flight) {
  const prices = [flight.price, flight.regularPrice, flight.originalPrice, flight.regularOriginalPrice, flight.fares?.[0]?.price]
  const nonZeroPrice = prices.find((price) => getPriceAmount(price) > 0)
  return nonZeroPrice || prices.find((price) => price !== null && price !== undefined) || {}
}

function getPriceAmount(price) {
  if (typeof price === "number") {
    return price
  }

  if (!price) {
    return Number.NaN
  }

  return Number(price.amount)
}

function getDatePart(value) {
  if (!value) {
    return ""
  }

  return String(value).slice(0, 10)
}

function getTimePart(value) {
  if (!value) {
    return ""
  }

  const timeMatch = String(value).match(/T(\d{2}:\d{2})/)
  return timeMatch ? timeMatch[1] : ""
}

function buildBookingUrl(origin, destination, date, numPassengers) {
  return `https://www.wizzair.com/pl-pl/booking/select-flight/${origin}/${destination}/${date}/null/${numPassengers}/0/0/null`
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function addDays(date, days) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function createRouteGroups(requests) {
  const routeGroupsByKey = new Map()

  for (const request of requests) {
    const key = `${request.origin}-${request.destination}`
    const routeGroup = routeGroupsByKey.get(key) || {
      origin: request.origin,
      destination: request.destination,
      dates: new Set(),
      requests: [],
    }

    if (!routeGroup.dates.has(request.date)) {
      routeGroup.dates.add(request.date)
      routeGroup.requests.push(request)
    }

    routeGroupsByKey.set(key, routeGroup)
  }

  return Array.from(routeGroupsByKey.values()).map((routeGroup) => {
    const dates = Array.from(routeGroup.dates).sort()

    return {
      origin: routeGroup.origin,
      destination: routeGroup.destination,
      from: dates[0],
      to: addDays(dates[dates.length - 1], 1),
      requests: routeGroup.requests.sort((left, right) => left.date.localeCompare(right.date)),
    }
  })
}

function formatRouteGroups(routeGroups) {
  return routeGroups.map((routeGroup) => `${routeGroup.origin}-${routeGroup.destination} ${routeGroup.from}..${routeGroup.to}`).join(", ")
}

function chunk(items, size) {
  const chunks = []

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }

  return chunks
}

module.exports = { getFlightData, getFlightDataBatch }
