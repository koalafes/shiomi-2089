// Run from repo root with Playwright and Chrome installed.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage()
 await page.goto(pathToFileURL(require('node:path').resolve('dist/index.html')).href)
 const data=await page.evaluate(()=>{
  const w=320,h=254,atlas=document.createElement('canvas'),ctx=atlas.getContext('2d')
  atlas.width=w*4;atlas.height=h*6
  const stage=new A.Scene(),light=new A.DirectionalLight(0xffedd9,2.4)
  light.position.set(-6,11,5)
  stage.add(light,new A.HemisphereLight(0xfffaff,0xa3b7dc,1.93))
  const view=new A.OrthographicCamera(-1,1,1,-1,.1,150)
  renderer.shadowMap.enabled=false;renderer.setPixelRatio(1);renderer.setSize(w,h)
  renderer.setClearColor(0x102639,1)
  renderer.clippingPlanes=[new A.Plane(vec(0,1,0),-1.73)]
  stage.add(group)
  for(const f of Object.values(forms)){
   const id='0,0'
   group.clear();halos.reset();batches={}
   city.tiles[id]=island(f.type)
   if(f.test)city.tiles[id].form=f.id
   owner=id;build(id);flush()
   const bounds=new A.Box3().setFromObject(group)
   const span=Math.max(11,bounds.max.y+2)
   const target=vec(0,(bounds.max.y+1.1)*.5,0)
   view.position.set(13,17,38).add(target);view.lookAt(target)
   view.top=span/2;view.bottom=-view.top;view.right=view.top*w/h;view.left=-view.right;view.updateProjectionMatrix()
   renderer.render(stage,view)
   ctx.drawImage(canvas,(f.index%4)*w,Math.floor(f.index/4)*h)
  }
  return atlas.toDataURL('image/webp',.92).split(',')[1]
 })
 require('node:fs').writeFileSync('dist/catalog.webp',Buffer.from(data,'base64'))
 }finally{await browser.close()}
})()
