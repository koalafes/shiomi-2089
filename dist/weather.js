'use strict'
function harborWeather(){
 const modes=['自動','雨','晴れ']
 let mode=0
 try{mode=Math.max(0,modes.indexOf(localStorage.getItem('shiomi-sky')))}catch{}
 const button=document.createElement('button')
 button.id='weather'
 button.style.cssText='font-size:13px;padding:0 6px;min-height:28px'
 $('#time').append(button)
 const wet=shared.wet
 // The same save always gets the same forecast. Never consume gameplay RNG.
 const autoRain=()=>{
  const day=floor(city.time/24),hour=city.time%24
  if(day===0)return hour>=16&&hour<23
  const start=3+floor(hash(day,71)*15)
  return hash(day,48)<.68&&hour>=start&&hour<start+2+floor(hash(day,19)*4)
 }
 function label(){
  button.textContent=mode?modes[mode]:autoRain()?'雨・自動':'晴・自動'
  button.title='天気を変更（見た目のみ）'
  button.setAttribute('aria-label','天気を変更　現在 '+button.textContent)
  button.classList.toggle('on',mode===1)
 }
 button.onclick=()=>{
  mode=(mode+1)%3
  try{localStorage.setItem('shiomi-sky',modes[mode])}catch{}
  label();toast('天気を「'+modes[mode]+'」に変更　潮位への影響なし')
 }
 label()
 const low=innerWidth<750
 const rt=new A.WebGLRenderTarget(low?320:640,low?200:380)
 const waterClip=[new A.Plane(vec(0,1,0),0)]
 const mirror=new A.PerspectiveCamera(),dir=vec(),up=vec()
 shared.bayMap.value=rt.texture
 // Camera-relative volume with world-anchored streaks. One line batch.
 const data=[]
 for(let i=0;i<(low?1700:4600);i++){
  let x=Math.random(),y=Math.random(),z=Math.random()
  data.push(x,y,z,0,x,y,z,1)
 }
 const g=new A.BufferGeometry()
 const rain=new A.LineSegments(g,new A.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{wet,clock:shared.clock},
  vertexShader:`
  uniform float clock,wet;
  attribute float tip;
  varying float alpha;
  void main(){
   vec3 velocity=vec3(3.,-24.-position.x*10.,1.);
   vec3 p=mod(position*55.+velocity*clock-cameraPosition,55.)-27.5;
   alpha=wet*(.13+.16*position.y)*smoothstep(1.,6.,length(p))*(1.-smoothstep(21.,27.,length(p)));
   gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition+velocity*tip*.019,1.);
  }`,
  fragmentShader:'varying float alpha;void main(){gl_FragColor=vec4(.71,.88,1.,alpha);}'
 }))
 // Keep both endpoints on the same side of the wrap boundary.
 g.setAttribute('position',new A.InterleavedBufferAttribute(new A.InterleavedBuffer(new Float32Array(data),4),3,0))
 g.setAttribute('tip',new A.InterleavedBufferAttribute(g.attributes.position.data,1,3))
 rain.frustumCulled=false
 scene.add(rain)
 let last=-1,prevHour=-1,prevSeed=null
 const mist=C(0x536584)
 return (dt,now)=>{
  if(prevHour!==floor(city.time)||city.seed!==prevSeed){label();prevHour=floor(city.time);prevSeed=city.seed}
  const rainOn=mode===1||(!mode&&autoRain())
  wet.value+=((rainOn?1:0)-wet.value)*(1-Math.exp(-dt*(mode?3:1)))
  scene.fog.color.lerp(mist,.55*wet.value)
  scene.fog.density=.0048+.004*wet.value
  sun.intensity*=1-.55*wet.value
  rain.visible=false
  if(now-last>(low?100:55)||last<0){
   last=now
   mirror.position.copy(camera.position)
   mirror.position.y=2*ocean.position.y-camera.position.y
   camera.getWorldDirection(dir);dir.y*=-1
   up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
   mirror.up.copy(up);mirror.lookAt(dir.add(mirror.position))
   mirror.projectionMatrix.copy(camera.projectionMatrix)
   mirror.updateMatrixWorld()
   shared.bayView.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   const showGrid=grid.visible,showRing=ring.visible
   grid.visible=ring.visible=ocean.visible=sky.visible=false
   waterClip[0].constant=-ocean.position.y
   renderer.clippingPlanes=waterClip
   renderer.setClearAlpha(0)
   renderer.setRenderTarget(rt);renderer.render(scene,mirror);renderer.setRenderTarget(null)
   renderer.setClearAlpha(1)
   renderer.clippingPlanes=[]
   ocean.visible=sky.visible=true;grid.visible=showGrid;ring.visible=showRing
  }
  rain.visible=wet.value>.01
 }
}
