// Browser pilots use the same buttons as the player. There are no shortcuts
// from the title to the simulation or to a course still in progress.
import assert from 'node:assert/strict'

export async function gate(page){
  await page.locator('.cp-start[data-step=title] .cp-go').waitFor()
  assert.equal(await page.locator('.cp-film video').count(),1)
  assert.equal(await page.locator('.cp-start canvas').count(),0)
}
export async function ready(page){
  await page.locator('.cp-paddock[data-ready=true] canvas,.cp-fault').first().waitFor()
  assert.equal(await page.locator('.cp-fault').count(),0,'Kingdom 3D preview failed')
}

export async function raceSetup(page,options={}){
  const {mode='Race',rider=0,model,record,touch=false}=options
  const press=async el=>touch?el.tap():el.click()
  const choose=name=>press(page.getByRole('button',{name,exact:true}))
  await gate(page)
  await choose('Start race')
  await page.getByRole('heading',{name:'Crownpaw Kingdom',exact:true}).waitFor()
  const maps=page.locator('.cp-course-grid .cp-tile')
  assert.equal(await maps.count(),8)
  assert.equal(await page.locator('.cp-course-grid [data-preview=true]').count(),7)
  if(mode!=='Race')await choose(mode)
  if(record){
    await record('race-courses')
    await press(maps.nth(5))
    assert.equal(await page.locator('.cp-start[data-locked=true]').count(),1)
    await record('race-in-progress')
    await choose('Back to Kingdom')
  }
  await choose('Choose driver')
  await ready(page)
  const drivers=page.locator('.cp-pilots [aria-pressed]')
  assert.equal(await drivers.count(),7)
  if(rider)await press(drivers.nth(rider))
  assert.equal(await drivers.nth(rider).getAttribute('aria-pressed'),'true')
  const label=await drivers.nth(rider).getAttribute('aria-label')
  if(record)await record('race-drivers')
  await choose('Choose kart')
  await ready(page)
  const karts=page.locator('.cp-karts [aria-pressed]')
  assert.equal(await karts.count(),7)
  if(model!=null)await press(karts.nth(model))
  if(record){
    await record('race-karts')
    await choose('Glider')
    await page.waitForTimeout(765)
    await record('race-glider')
    await choose('Glider')
  }
  return label
}

export async function exitGrid(page){
  for(const step of ['kart','driver','course']){
    await page.locator('.cp-start[data-step='+step+']').waitFor()
    await page.getByRole('button',{name:'Back',exact:true}).click()
  }
  await gate(page)
}
