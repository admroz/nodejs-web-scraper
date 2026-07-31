const puppeteer = require("puppeteer")
// const fs = require("fs")

const AIRLINE = "Ryanair"

async function getFlightData(origin, destination, date, numPassengers) {
  const browser = await puppeteer.launch()
  const page = await browser.newPage()
  const url = `https://www.ryanair.com/pl/pl/trip/flights/select?adults=${numPassengers}&teens=0&children=0&infants=0&dateOut=${date}&dateIn=&isConnectedFlight=false&discount=0&isReturn=false&promoCode=&originIata=${origin}&destinationIata=${destination}&tpAdults=${numPassengers}&tpTeens=0&tpChildren=0&tpInfants=0&tpStartDate=${date}&tpEndDate=&tpDiscount=0&tpPromoCode=&tpOriginIata=${origin}&tpDestinationIata=${destination}`

  await page.goto(url)
  let content = await page.content()
  // fs.writeFileSync("output/ryanair.html", content)

  await page.waitForSelector("button[data-ref='cookie.accept-all']")
  await page.evaluate(() => {
    const approveButton = document.querySelectorAll("button[data-ref='cookie.accept-all']")[0]
    approveButton.click()
  })

  content = await page.content()
  // fs.writeFileSync("output/ryanair2.html", content)

  let flightData = {}
  try {
    await page.waitForSelector(".flight-info__hour", { timeout: 3000 })

    flightData = await page.evaluate(() => {
      const times = Array.from(document.querySelectorAll(".flight-info__hour")).map((el) => el.innerText)
      const cities = Array.from(document.querySelectorAll(".flight-info__city")).map((el) => el.innerText)
      const prices = Array.from(document.querySelectorAll(".flight-card-summary__full-price")).map((el) => el.innerText)

      return {
        times,
        cities,
        prices,
      }
    })
  } catch (error) {
    flightData = {
      times: [],
      cities: [],
      prices: [],
    }
  }

  await browser.close()

  return {
    airline: AIRLINE,
    url,
    flights: flightData.prices.map((price, index) => ({
      airline: AIRLINE,
      date,
      departureTime: flightData.times[index * 2],
      arrivalTime: flightData.times[index * 2 + 1],
      origin,
      destination,
      price,
      url,
    })),
  }
}

module.exports = { getFlightData }
