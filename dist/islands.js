'use strict'
const ports=$('#ports')
const harbors=[
 {name:'潮見市',tone:'#ffae7a',label:'首都湾',note:'街づくりの起点。鉄道と商業が集まる本島。'},
 {name:'翠波島',tone:'#85f6b6',label:'緑の群島',note:'海田の食料が各レベル＋50人分。海を渡って農園を広げよう。'},
 {name:'星灯島',tone:'#c1acff',label:'星空の工業港',note:'中央駅の発電量＋24 MW。研究所と工場のための夜の港。'}
]
const cityAt=i=>i===region?city:islands[i]
const cameras=[null,null,null]
function pioneer(i){
 const v=initial(true)
 v.seed=i===1?628:918
 v.time=i===1?9:21
 v.free=city.free
 const layout=i===1?
 {'1,0':'home','-1,0':'farm','0,1':'gen','0,-1':'shop','-2,0':'park','2,0':'land','2,-1':'land'}:
 {'1,0':'home','0,1':'home','-1,0':'farm','0,-1':'lab','-2,0':'gen','-3,0':'land','3,0':'shop','3,-1':'land'}
 for(const [id,type] of Object.entries(layout))v.tiles[id]=island(type,2)
 if(i===2)v.links.push(['1,0','3,0'])
 return v
}
function portCount(){
 return Object.entries(city.tiles).filter(([id,v])=>v.type!=='hub'&&v.type!=='land'&&live[id].connected).length
}
function islandStatus(){
 $('#portName').textContent=harbors[region].name
 $('#portMobile').textContent=harbors[region].name+' ▾'
 if(region===1&&!city.routeOpen&&portCount()>=12){
  city.routeOpen=true;toast('星灯島への航路が開通！　M で出航');logBay('星灯島への航路が開通');save()
 }
}
function canTravel(i){return i!==2||!!cityAt(i)||city.free||cityAt(1)?.routeOpen}
function chart(v){
 let radius=5
 for(const id in v.tiles)radius=max(radius,dist(id,'0,0')+1)
 const w=radius*20,h=w*.9
 const p=id=>pos(id).join(',')
 const line=v.links.map(([a,b])=>'<path d="M'+p(a)+' L'+p(b)+'" stroke="#ffcf84" stroke-width="1.5" stroke-dasharray="3 2"/>').join('')
 let cells=''
 for(const [id,tile] of Object.entries(v.tiles)){
  const [x,z]=pos(id)
  cells+='<path transform="translate('+x+' '+z+')" d="M0 -5L4.33 -2.5V2.5L0 5L-4.33 2.5V-2.5Z" fill="'+(kinds[tile.type][3]||'#ff9167')+'"/>'
 }
 return '<svg class="chart" aria-hidden="true" viewBox="'+[-w/2,-h/2,w,h].join(' ')+'">'+line+cells+'</svg>'
}
function openPorts(){
 closePlans();keys.clear()
 const list=$('#destinations');list.replaceChildren()
 for(const [i,h] of harbors.entries()){
  const saved=cityAt(i),here=region===i,locked=!canTravel(i),v=saved||pioneer(i)
  const tile=document.createElement('section')
  tile.style.setProperty('--tint',h.tone)
  const pop=Object.values(v.tiles).reduce((s,t)=>s+round(t.p),0)
  const details=saved?Object.keys(v.tiles).length+'区画　'+pop+'人':'初期予算 ¥2,400'
  tile.innerHTML='<div>'+chart(v)+'<small>'+h.label+'</small></div><h3>'+h.name+'</h3><small>'+details+'</small><p>'+h.note+'</p>'
  const b=document.createElement('button')
  b.dataset.region=i;b.disabled=locked||here
  b.textContent=here?'現在地':locked?'翠波島で12施設を稼働':saved?'この島へ移動':'開拓する'
  b.onclick=()=>travel(i);tile.append(b)
  if(i===1&&saved&&!cityAt(2)&&!city.free){
   const info=document.createElement('small')
   info.textContent=saved.routeOpen?'星灯島への航路 開通済み':(here?'稼働 '+portCount()+' / 12　':'')+'駅・更地を除く'
   tile.insertBefore(info,b)
  }
  if(saved){
   const map=tile.querySelector('.chart')
   map.classList.add('jump')
   map.parentElement.querySelector('small').textContent=here?'地図から移動':h.label
   map.onclick=e=>{
    const p=map.createSVGPoint()
    p.x=e.clientX;p.y=e.clientY
    const point=p.matrixTransform(map.getScreenCTM().inverse())
    if(!here)travel(i)
    else {ports.close();choose('pick');resetFocus()}
    target.set(clamp(point.x,-225,225),5,clamp(point.y,-200,200))
    pitch=.72;radius=innerWidth<750?67:47
   }
  }
  list.append(tile)
 }
 ports.showModal();ports.scrollTop=0
}
function travel(i){
 if(![0,1,2].includes(i)||region===i||!canTravel(i))return
 setSpeed(0)
 const dest=cityAt(i)||pioneer(i)
 cameras[region]=currentView()
 histories[region]=historyStack
 islands[region]=city
 for(const field of ['permits','built'])dest[field]=[...new Set([...(dest[field]||[]),...(city[field]||[])])]
 region=i;city=dest;islands[i]=null;historyStack=histories[i]
 ports.close();choose('pick');center();keys.clear();points.clear()
 watchedLink=null;railChoice=null;trains=[];festival=-1;flare.count=0;$('#reward').hidden=true
 const view=cameras[i]
 if(view){target.copy(view.target);yaw=view.yaw;radius=view.radius;pitch=view.pitch}
 refresh();toast(harbors[i].name+'に到着　時間を止めています')
}
$('#brand').onclick=$('#portMobile').onclick=openPorts
$('#portClose').onclick=()=>ports.close()

function portStation(x,y,z){
 const green=region===1,glow=green?0x89ffc9:0xc0a3ff
 cyl(x,y+1.25,z,3.35,2.5,ink)
 cyl(x,y+1.78,z,3.38,.62,glow,true)
 if(green){
  for(let j=0;j<4;j++)kit.place('pagoda',x,y+2.51+j*1.59,z,1.2-j*.18,1,1.2-j*.18,0,0x35a595)
  for(let j=0;j<6;j++)tree(x+cos(j*T/6)*3.63,y,z+sin(j*T/6)*3.63,.84,j%2===0)
  cyl(x,y+9.8,z,.08,2.5,gold,true)
 }else{
  for(let j=0;j<3;j++){
   let a=T*j/3
   beam(vec(x+3*cos(a),y+2,z+3*sin(a)),vec(x,y+15,z),.65,.65,white)
  }
  for(let h of [6,9,12]){
   cyl(x,y+h,z,3.8-h*.16,.5,ink)
   cyl(x,y+h+.29,z,3.8-h*.16,.16,glow,true)
  }
  part('ball',x,y+15,z,1.62,1.62,1.62,glow,0,true)
  halos.add(x,y+15,z,7,glow)
 }
 sign(x,y+2.18,z+3.45,green?'翠波駅':'星灯駅',green?'#116455':'#463197',1.16,3.1)
}
function isletHills(distance){
 for(let i=0;i<46;i++){
  const a=i*2.4,r=distance+hash(i,12)*42,x=cos(a)*r,z=sin(a)*r,h=8+hash(i,4)*24
  part('cone',x,1,z,18,h,15,0x24625e,a)
  part('cone',x,h*.36,z,12,h*.62,10,0x62a66d,a)
 }
}
