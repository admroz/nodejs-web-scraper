const puppeteer = require("puppeteer")
// const fs = require("fs")

async function getFlightData(origin, destination, date, numPassangers) {
  const browser = await puppeteer.launch()
  const page = await browser.newPage()
  const url = `https://www.ryanair.com/pl/pl/trip/flights/select?adults=${numPassangers}&teens=0&children=0&infants=0&dateOut=${date}&dateIn=&isConnectedFlight=false&discount=0&isReturn=false&promoCode=&originIata=${origin}&destinationIata=${destination}&tpAdults=${numPassangers}&tpTeens=0&tpChildren=0&tpInfants=0&tpStartDate=${date}&tpEndDate=&tpDiscount=0&tpPromoCode=&tpOriginIata=${origin}&tpDestinationIata=${destination}`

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
      const times = Array.from(document.querySelectorAll(".flight-info__hour")).map((el) => el.innerText) // Replace with actual selector
      const cities = Array.from(document.querySelectorAll(".flight-info__city")).map((el) => el.innerText) // Replace with actual selector
      const pricies = Array.from(document.querySelectorAll(".flight-card-summary__full-price")).map((el) => el.innerText) // Replace with actual selector

      return {
        times: times,
        cities: cities,
        prices: pricies,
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

  flightData.url = url
  return flightData
}

module.exports = { getFlightData }
