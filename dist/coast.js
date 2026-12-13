'use strict'
// Keep rendered services independent of the simulation graph. All bridges
// still carry commuters even when their train is not being watched.
let watchedLink=null,bridgeChoices=[]
function edgeKey(a,b){return [a,b].sort().join('|')}
function planFleet(){
 let land=new Set(['0,0']),occupied=new Set(),local=new Set()
 for(let id of land)for(let next of adj[id])land.add(next)
 bridgeChoices=edges.filter(([a,b])=>dist(a,b)>1).map(([a,b])=>({a,b,id:edgeKey(a,b),length:vec2Distance(a,b)})).sort((a,b)=>b.length-a.length)
 let link=bridgeChoices.find(t=>t.id===watchedLink)||bridgeChoices.find(t=>land.has(t.a)&&land.has(t.b))||bridgeChoices[0]
 watchedLink=link?.id
 // One central service and one outer service. Avoid overlapping island loops.
 let pairs=edges.filter(([a,b])=>dist(a,b)===1&&land.has(a)&&land.has(b))
 let hub=pairs.find(pair=>pair.includes('0,0')&&pair.some(id=>city.tiles[id].type==='park'))||pairs.find(pair=>pair.includes('0,0'))
 function add(pair){
 if(!pair)return
 local.add(edgeKey(...pair));pair.forEach(id=>occupied.add(id))
 }
 add(hub)
 if(link){occupied.add(link.a);occupied.add(link.b)}
 add(pairs.filter(pair=>pair.every(id=>!occupied.has(id))).sort((a,b)=>coastScore(b)-coastScore(a))[0])
 return local
}
function vec2Distance(a,b){
 let [x,z]=pos(a),[X,Z]=pos(b)
 return hypot(X-x,Z-z)
}
function coastScore(pair){
 return pair.reduce((n,id)=>n+dist(id,'0,0')+(districtAt(id)?5:0),0)
}
// The excursion track sits outside the convex shoreline, so a growing city
// cannot place a building on the water crossing.
function shoreline(){
 let points=Object.keys(city.tiles).map(id=>{let [x,z]=pos(id);return {x,z,id}}).sort((a,b)=>a.x-b.x||a.z-b.z)
 function half(list){
 let h=[]
 for(let p of list){
 while(h.length>1){
 let a=h.at(-2),b=h.at(-1)
 if((b.x-a.x)*(p.z-a.z)>(b.z-a.z)*(p.x-a.x))break
 h.pop()
 }
 h.push(p)
 }
 return h.slice(0,-1)
 }
 let hull=half(points).concat(half(points.slice().reverse()))
 let best=null
 hull.forEach((p,i)=>{
 let q=hull[(i+1)%hull.length],dx=q.x-p.x,dz=q.z-p.z,L=hypot(dx,dz)
 if(!L)return
 let nx=dz/L,nz=-dx/L,score=min(L,36)+nz*12+nx*3
 if(!best||score>best.score)best={p,q,nx,nz,L,score}
 })
 return best
}
function coastLine(){
 if(!edges.length)return
 let side=shoreline()
 if(!side)return
 let {p,q,nx,nz,L}=side
 let span=clamp(L,22,54),base=5.15,R=5.8
 function at(s,h,w){
 let t=s-span/2
 return vec((p.x+q.x)/2-nz*t+nx*w,h,(p.z+q.z)/2+nx*t+nz*w)
 }
 owner='@coast'
 let route=[],near=7.1,far=near+2*R
 // A level viaduct with two continuous return bends.
 for(let j=0;j<32;j++)route.push(at(span*j/32,base,far))
 for(let j=0;j<32;j++)route.push(at(span+R*sin(j*PI/32),base,near+R+R*cos(j*PI/32)))
 for(let j=0;j<32;j++)route.push(at(span*(1-j/32),base,near))
 for(let j=0;j<32;j++)route.push(at(-R*sin(j*PI/32),base,near+R-R*cos(j*PI/32)))
 route.push(route[0])
 for(let j=1;j<route.length;j++){
 let a=route[j-1],b=route[j]
 rail(a,b)
 if(j%8===0){
 cyl(b.x,base/2,b.z,.24,base,blue)
 cyl(b.x,base-.51,b.z,.33,.13,aqua,true)
 }
 }
 const koi=at(span*.5,0,near+R)
 koiPoint=koi
 kit.place('koi',koi.x,0,koi.z,1,1,1,Math.atan2(nx,nz))
 halos.add(koi.x,9.55,koi.z,3.1,gold)
 halos.add(koi.x,4,koi.z,4,aqua)
 // Put stays on the city side so that the sea-facing camera stays clear.
 for(let s of [span*.22,span*.78]){
 let top=base+5
 for(let side of [-1]){
 let w=far+side*1.16
 beam(at(s,0,w),at(s,top+.34,w),.32,.32,white)
 beam(at(s,top+.34,w),at(s,top+.52,w),.33,.33,gold,true)
 for(let t of [-.2,-.13,-.06,.06,.13,.2])
 beam(at(s,top-.2,w),at(s+span*t,base,far+side*.47),.055,.055,white)
 }
 }
 owner=null
 makeTrain(route,1,p.id,q.id,'coast',span)
}
