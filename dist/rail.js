'use strict'
const timetable=document.createElement('dialog')
timetable.id='timetable';document.body.append(timetable)
const railAnchor=vec()
let panTarget=null
let slow=true,view='steady',heading=0,enterRide=false,aim=0,elevation=0,zoom=1,photo=false,railChoice=null
const railModes={steady:[1.02,8.3],chase:[.53,5.7],cab:[.06,0]}
function running(tr){return tr.kind==='coast'||!!(live[tr.a]?.connected&&live[tr.b]?.connected)}
function trainCode(tr){return 'T'+String(trains.indexOf(tr)+1).padStart(2,'0')}
function station(id){
 let site=districtAt(id)
 return site?visions[bay().sites.indexOf(site)].name:city.tiles[id].form?buildingName(city.tiles[id]):({home:'住宅街',shop:'横丁',gen:'潮力港',farm:'海田',park:'桜の社',lab:'研究所',hub:'潮見中央',land:'埠頭'})[city.tiles[id].type]
}
function lineName(tr){if(tr.kind==='coast')return '潮見スカイライン';return station(tr.a)+' ↔ '+station(tr.b)}
function colorOf(tr){if(tr.kind==='coast')return '#69f4ff';if(tr.kind==='link')return '#ffac91';return tr.i%2?'#86ffe5':'#ffcf70'}
function openRail(wanted){
 let active=trains.filter(running)
 if(!active.length)return toast('運行中の列車がありません。中央駅の隣に島をつなぎましょう')
 keys.clear();points.clear()
 let current=active.find(t=>t.id===wanted)||(ride&&active.find(t=>t.id===railChoice))||active[0]
 timetable.innerHTML='<button id="railClose">閉じる</button><small>SHIOMI RAILWAY</small><h2>乗る列車を選ぶ</h2><div id="crossings"><button id="coastRide">海上橋を渡る</button><button id="koiRide">昇鯉灯台を見る</button><div id="ownBridge"><select id="bridgeList" aria-label="自分で引いた架線"></select><button id="linkRide">この架線を渡る</button></div></div><div class="pickGrid"><div class="network"><svg id="routes" viewBox="0 0 420 336" aria-label="列車の現在地と路線図"></svg><div id="routeCaption"></div></div><div id="services"></div></div><div class="row confirmRail"><span id="summary"></span><button class="on" id="board">乗車する</button></div>'
 $('#railClose').onclick=()=>timetable.close()
 const coast=active.find(t=>t.kind==='coast')
 $('#koiRide').hidden=!coast
 $('#koiRide').onclick=()=>{
  timetable.close();crossBridge(coast)
  coast.distance=coast.span*.5
  aim+=1.16-PI/2;elevation=.14
 }
 $('#coastRide').hidden=!coast
 $('#coastRide').onclick=()=>{timetable.close();crossBridge(coast)}
 let options=$('#bridgeList')
 for(let t of bridgeChoices){
 let o=new Option(lineName(t)+'　'+t.a+' / '+t.b+(running(t)?'':'（運休）'),t.id)
 o.disabled=!running(t);options.add(o)
 }
 $('#ownBridge').hidden=!bridgeChoices.length
 options.value=bridgeChoices.find(t=>t.id===watchedLink&&running(t))?.id||bridgeChoices.find(running)?.id||''
 $('#linkRide').disabled=!options.value
 $('#linkRide').onclick=()=>{
 let id=options.value
 if(!id)return
 timetable.close()
 if(watchedLink!==id){
 if(ride)tour()
 watchedLink=id;rebuild()
 }
 crossBridge(trains.find(t=>t.id===id))
 }
 const lines=[...bridgeChoices,...trains.filter(t=>t.kind==='local')]
 const stations=[...new Set(lines.flatMap(t=>[t.a,t.b]))],coords=stations.map(pos)
 if(coast)for(let j=0;j<60;j++){let v=coast.sample(j*coast.length/60);coords.push([v.x,v.z])}
 let xs=coords.map(p=>p[0]),zs=coords.map(p=>p[1])
 let cx=(max(...xs)+min(...xs))/2,cz=(max(...zs)+min(...zs))/2
 let scale=min(330/(max(...xs)-min(...xs)+7),254/(max(...zs)-min(...zs)+7))
 let xy=(x,z)=>[210+(x-cx)*scale,168+(z-cz)*scale]
 let point=i=>xy(...pos(i))
 let map=$('#routes')
 let ink=lines.map(({a,b})=>'<path d="M'+point(a)+'L'+point(b)+'" stroke="#425c77" stroke-width="3"/>').join('')
 for(let id of stations){
 let [x,y]=point(id)
 ink+='<circle cx="'+x+'" cy="'+y+'" r="'+min(28,4.4*scale)+'" stroke="#3b5772" stroke-width="1.5" fill="#17304a"/>'
 }
 if(coast){let d='';for(let j=0;j<=100;j++){let p=coast.sample(j*coast.length/100);d+=(j?'L':'M')+xy(p.x,p.z)}ink+='<path d="'+d+'" fill="none" stroke="#5c93ae" stroke-width="2"/>'}
 ink+='<path id="selectedTrack" stroke-width="4" fill="none"/>'
 const pins=[],nodes=new Map(),rows=new Map()
 for(let tr of active){
 let p=tr.sample(tr.distance),[x,y]=xy(p.x,p.z),X=x,Y=y
 for(let i=0;i<100&&pins.some(([a,b])=>hypot(X-a,Y-b)<33);i++){
 X=clamp(x+cos(i*2.4)*5*Math.sqrt(i+1),17,403);Y=clamp(y+sin(i*2.4)*5*Math.sqrt(i+1),17,319)
 }
 pins.push([X,Y])
 ink='<path d="M'+x+','+y+'L'+X+','+Y+'" stroke="#a4bcd2"/>'+ink+'<g class="trainDot" transform="translate('+X+' '+Y+')" style="--line:'+colorOf(tr)+'"><circle r="15"/><text y="4" text-anchor="middle">'+trainCode(tr).slice(1)+'</text></g>'
 }
 map.innerHTML=ink
 function select(tr,scroll){
 current=tr
 for(let [t,node] of nodes){node.classList.toggle('active',t===tr);rows.get(t).setAttribute('aria-pressed',String(t===tr))}
 if(scroll)rows.get(tr).scrollIntoView({block:'nearest'})
 let shape=''
 for(let i=0;i<=160;i++){let p=tr.sample(tr.length*i/160);shape+=(i?'L':'M')+xy(p.x,p.z)}
 $('#selectedTrack').setAttribute('d',shape);$('#selectedTrack').setAttribute('stroke',colorOf(tr))
 $('#routeCaption').textContent='運行中 '+active.length+'本　／　数字を選んで経路を確認'
 $('#summary').textContent=trainCode(tr)+'　'+lineName(tr)
 $('#board').textContent=tr.kind!=='local'?'橋の始点から乗る':ride?(tr.id===railChoice?'乗車中に戻る':'乗り換える'):'乗車する'
 }
 let dots=map.querySelectorAll('.trainDot')
 active.forEach((tr,i)=>{
 let row=document.createElement('button');row.style.setProperty('--line',colorOf(tr))
 let label=tr.kind==='coast'?'海上展望線　・　水上を周回':tr.kind==='link'?'自分の架線　'+tr.a+' / '+tr.b:'市内線　'+tr.a+' / '+tr.b
 row.innerHTML='<span>'+trainCode(tr)+'</span><div>'+lineName(tr)+'<small>'+label+'</small></div>'
 row.onclick=()=>select(tr,false)
 $('#services').append(row);rows.set(tr,row);nodes.set(tr,dots[i])
 dots[i].onclick=()=>select(tr,true)
 })
 $('#board').onclick=()=>{timetable.close();if(current.kind!=='local')crossBridge(current);else if(!ride||railChoice!==current.id)boardTrain(current)}
 timetable.showModal();select(current,true)
}
function pickTrain(x,y){
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
 let car=ray.intersectObjects(trains.filter(running).map(tr=>tr.root),true)[0]
 let cover=ray.intersectObjects(group.children.filter(o=>o.isInstancedMesh),false)[0]
 if(car&&(!cover||cover.distance>=car.distance-.1)){
 openRail(car.object.parent.userData.train);return true
 }
 let id=cover?.object.userData.ids[cover.instanceId]
 if(!id?.startsWith('@'))return false
 id=id.slice(1)
 if(id==='coast')crossBridge(trains.find(t=>t.kind==='coast'))
 else if(bridgeChoices.some(t=>t.id===id&&running(t))){
 watchedLink=id;rebuild();crossBridge(trains.find(t=>t.id===id))
 }else toast('この架線は運休中です')
 return true
}
function crossBridge(tr){
 if(!tr||!running(tr))return
 tr.distance=tr.start+min(1.7,tr.span*.13)
 view='steady'
 boardTrain(tr)
 // Look from the seaward side, keeping the bridge and skyline in one shot.
 let v=tr.sample(tr.start+tr.span*.8).sub(tr.sample(tr.start))
 let angle=Math.atan2(v.x,v.z)
 let side=-1
 if(tr.kind==='link'){
 // Compare both banks along the whole crossing, not just at the departure point.
 let mid=tr.sample(tr.length/4)
 function crowding(side){
 let a=angle+side*1.4
 return Object.keys(city.tiles).reduce((sum,id)=>{
 let [x,z]=pos(id),r=hypot(x-mid.x+sin(a)*10,z-mid.z+cos(a)*10)
 return sum+1/(1+r*r)
 },0)
 }
 if(crowding(1)<crowding(-1))side=1
 }
 aim=angle+side*(tr.kind==='coast'?1.16:1.4)-(PI+yaw)
 elevation=tr.kind==='coast'?.31:.53
 zoom=innerWidth<680?2.24:1.72
}
$('#replayBridge').onclick=()=>crossBridge(trains[rideIndex])
function boardTrain(tr){
 if(!tr||!running(tr))return
 window.clearPin?.();points.clear();keys.clear()
 rideIndex=trains.indexOf(tr);railChoice=tr.id;ride=true;enterRide=true
 $('#ui').hidden=true;$('#railControls').hidden=false
 $('#replayBridge').hidden=tr.kind==='local'
 $('#trainName').innerHTML='<small>'+trainCode(tr)+'　列車を選ぶ</small>'+lineName(tr)
 $('#trainName').style.borderColor=colorOf(tr)
 railReset()
}
function tour(){
 ride=false;setPhoto(false);points.clear();keys.clear()
 $('#ui').hidden=false;$('#railControls').hidden=true
 camera.fov=42;camera.updateProjectionMatrix()
}
function cycleTrain(direction){
 let list=trains.filter(running)
 if(!list.length)return tour()
 boardTrain(list[(list.indexOf(trains[rideIndex])+direction+list.length)%list.length])
}
function railReset(){
 $('#panView').hidden=view!=='cab';$('#railHint').hidden=view==='cab'
 panTarget=null;aim=0;zoom=1;elevation=railModes[view][0]
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===view))
}
function railZoom(delta){zoom=clamp(zoom*Math.exp(delta),.6,2.35)}
function railDrag(e){
 let x=e.clientX,y=e.clientY
 if(points.size===2){
 let [a,b]=points.get(e.pointerId),[u,v]=[...points].find(([key])=>key!==e.pointerId)[1]
 railZoom(Math.log(max(1,hypot(a-u,b-v))/max(1,hypot(x-u,y-v))))
 }else{
 panTarget=null
 let sense=view==='cab'?1:-1
 aim+=sense*(x-lastX)*.006
 elevation=clamp(elevation+sense*(y-lastY)*.005,view==='cab'?-.92:.06,1.49)
 }
 points.set(e.pointerId,[x,y]);lastX=x;lastY=y
}
function followRail(tr,dt){
 let center=vec(),d=tr.distance
 for(let n=-5;n<=5;n++)center.addScaledVector(tr.sample(d+n*.35),(6-abs(n))/36)
 let tangent=tr.sample(d+2.8).sub(tr.sample(d-1.2))
 let base=view==='steady'?PI+yaw:Math.atan2(tangent.x,tangent.z)
 if(enterRide)heading=base
 let diff=Math.atan2(sin(base-heading),cos(base-heading))
 heading+=clamp(diff*(1-Math.exp(-dt*2.7)),-dt*.65,dt*.65)
 if(keys.size)panTarget=null
 if(panTarget!==null){
 let diff=panTarget-aim
 aim+=clamp(diff*(1-Math.exp(-dt*5)),-dt*1.9,dt*1.9)
 if(abs(diff)<.001)panTarget=null
 }
 aim+=dt*1.4*(keys.has('arrowleft')-keys.has('arrowright'))
 elevation=clamp(elevation+dt*(keys.has('arrowdown')-keys.has('arrowup')),view==='cab'?-.92:.06,1.49)
 let angle=heading+aim,dir=vec(sin(angle)*cos(elevation),-sin(elevation),cos(angle)*cos(elevation))
 railAnchor.lerp(center,enterRide?1:1-Math.exp(-dt*10))
 let cab=view==='cab',goal=railAnchor.clone()
 if(cab)goal.y+=1.55
 else{goal.y+=.65;goal.addScaledVector(dir,-railModes[view][1]*zoom)}
 let fov=cab?clamp(67*zoom,33,90):45
 camera.fov+=(fov-camera.fov)*(enterRide?1:1-Math.exp(-dt*10));camera.updateProjectionMatrix()
 camera.position.copy(goal)
 camera.lookAt(camera.position.clone().add(dir))
 enterRide=false
}
function setPhoto(value){
 photo=value;$('#railControls').classList.toggle('photo',value)
 $('#railHide').textContent=value?'操作を表示':'隠す'
}
function railKey(e,k){
 if(k.startsWith('arrow')){e.preventDefault();keys.add(k);return}
 if(e.repeat)return
 if(k==='escape')photo?setPhoto(false):tour()
 if(k==='r')openRail()
 if(k==='h')setPhoto(!photo)
 if(k==='0')railReset()
 if(k==='['||k===']')cycleTrain(k==='['?-1:1)
}
document.querySelectorAll('[data-side]').forEach(button=>button.onclick=()=>{
 let offset=+button.dataset.side*PI/2-aim
 panTarget=aim+Math.atan2(sin(offset),cos(offset))
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){aim=panTarget;panTarget=null}
})
$('#trainPrev').onclick=()=>cycleTrain(-1)
$('#trainNext').onclick=()=>cycleTrain(1)
$('#trainName').onclick=()=>openRail()
$('#leaveTrain').onclick=tour
$('#snap').onclick=()=>{
 renderer.render(scene,camera)
 let link=document.createElement('a')
 link.download='Shiomi-'+trainCode(trains[rideIndex])+'-'+Date.now()+'.png'
 link.href=canvas.toDataURL('image/png');link.click()
}
$('#railHide').onclick=()=>setPhoto(!photo)
$('#slow').onclick=()=>$('#slow').classList.toggle('on',slow=!slow)
$('#railReset').onclick=railReset
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
 if(b.dataset.view===view)return
 view=b.dataset.view;enterRide=true;railReset()
})
