import { post } from './script.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:840}})
 page.setDefaultTimeout(45000)
 page.on('pageerror',e=>console.log(e.message))
 let calls=0
 await page.route('https://script.google.com/**', async route=>{
  const result = post(route.request().postData())
  assert(result.ok)
  const {id,values}=route.request().postDataJSON()
  assert.equal(!!values.partnerFirst,width===1280)
  calls++
  await new Promise(r=>setTimeout(r,400))
  await route.fulfill({json:calls===1?{ok:true,id:'wrong'}:result,headers:{'access-control-allow-origin':'*'}})
 })
 await page.goto('http://127.0.0.1:5173')
 await page.locator('.envelope-button').click()
 const link=page.locator('.letter-copy button')
 await page.waitForSelector('[data-stage=opened]')
 console.log(width,await page.locator('.letter-copy').evaluate(e=>[e.scrollHeight,e.clientHeight]))
 await link.click()
 await page.waitForTimeout(800)
 const field=k=>page.locator('[name='+k+']')
 await field('guestFirst').fill('Test')
 await page.locator('#details button.details-link').click()
 await page.waitForTimeout(700)
 await link.click()
 assert.equal(await field('guestFirst').inputValue(),'Test')
 await field('guestTitle').selectOption('Mrs')
 for(const [k,v] of Object.entries({guestLast:'Test',email:'test@example.org',phone:'+1 (416) 555-0101',line1:'123 Example',city:'Toronto',region:'ON',zip:'A1A 1A1',country:'Canada'})) await field(k).fill(v)
 if(width===1280){await page.check('.partner input');await field('partnerFirst').fill('Example')}
 await page.locator('.send').dblclick()
 assert(await page.locator('.spinner').isVisible())
 assert(await page.locator('.send').isDisabled())
 await page.waitForSelector('[role=alert]')
 assert.equal(calls,1)
 await page.locator('.send').click()
 await page.waitForSelector('#details [role=status]')
 assert.equal(calls,2)
 assert.equal(await page.locator('.thank-you h2').innerText(),'Thank you!')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log('passed',width)
 await page.close()
}
}finally{await browser.close()}
