// From the repo root, with Playwright and Chrome installed.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1320,height:810}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  page.setDefaultTimeout(8000)
  await page.goto(pathToFileURL(require('node:path').resolve('dist/index.html')).href)
  assert.deepEqual(await page.evaluate(()=>{
   const legacy=initial()
   validatePlans(legacy);reset(legacy);setSpeed(0)
   return [edges.length,trains.length,stats.pop,stats.energy,stats.food]
  }),[25,3,114,54,245])
  await page.keyboard.press('b')
  assert.equal(await page.locator('#cards button:disabled').count(),3)
  await page.click('#libraryClose')
  await page.evaluate(()=>inspect('1,0'))
  await page.click('#up');await page.click('#up')
  assert.equal(await page.locator('#up').isDisabled(),true)
  await page.click('#evolve')
  await page.click('[data-form=tower]')
  assert.deepEqual(await page.evaluate(()=>[city.tiles['1,0'].form,city.coins,stats.capacity]),['tower',380,450])
  await page.keyboard.press('z')
  assert.deepEqual(await page.evaluate(()=>[city.tiles['1,0'].n,city.coins,stats.capacity]),[3,1860,300])
  assert.equal(await page.evaluate(()=>{
   city.free=true;simulate()
   let j=0
   for(const f of Object.values(forms)){
    const id=key(j%6-3,3+floor(j/6));j++
    showCatalog(f.type)
    document.querySelector('[data-form="'+f.id+'"]').click()
    act(id)
    if(formKey(city.tiles[id])!==f.id)throw Error(f.id)
   }
   validatePlans(city);validateBay(city)
   return city.built.length
  }),24)
  await page.reload()
  assert.equal(await page.evaluate(()=>city.built.length),24)
  assert.deepEqual(await page.evaluate(()=>{
   const v=initial(true);v.free=true
   for(const [id,name] of Object.entries({'-2,0':'wheel','-1,0':'aquarium','1,0':'inn','0,1':'park','0,2':'market','-1,2':'fish','0,-1':'neon','1,-1':'robot'})){
    const f=forms[name],tile=v.tiles[id]=island(f.type)
    if(f.test)tile.form=f.id
   }
   reset(v);setSpeed(0)
   const active=[stats.pairs.length,stats.extraPower,stats.food]
   city.tiles['-1,2'].h=0;city.time=3;simulate()
   active.push(stats.pairs.length)
   city.time=17;choose('link');act('-2,0');act('1,0')
   return active
  }),[4,24,300,3])
  for(const [id,kind] of [['linkRide','link'],['koiRide','coast']]){
   await page.keyboard.press('r');await page.click('#'+id)
   assert.equal(await page.evaluate(()=>trains[rideIndex].kind),kind)
   await page.click('#leaveTrain')
  }
  assert.deepEqual(errors,[])
  console.log('Legacy city, branch, undo, all 24 plans, reload, 4 synergies, flooding and both train views OK')
 }finally{await browser.close()}
})()
