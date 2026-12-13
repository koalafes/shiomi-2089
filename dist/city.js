'use strict'
const $=s=>document.querySelector(s),{sin,cos,PI,hypot,abs,min,max,round,floor}=Math,T=PI*2,clamp=(v,a,b)=>min(b,max(a,v))
const kinds={
pick:['調査',0,'島を選んで増築や稼働状況を確認','#cff8ff','M4 3l16 9-7 2-3 7z'],
home:['住宅',180,'集合住宅 • 60人が暮らせる','#ffba86','M3 11l9-8 9 8v10h-7v-7h-4v7H3z'],
shop:['商店',220,'横丁 • 雇用45人、観光収入','#f498bb','M3 9l2-6h14l2 6M3 10q2 4 6 0 3 4 6 0 4 4 6 0M5 13v8h14v-8 M10 21v-6h4v6'],
gen:['潮力',240,'潮力発電 • 8〜22 MW、雇用8人','#6de4ff','M12 3v9m0 0l-8 5m8-5 8 5M12 12v9M3 21q2-2 5 0t5 0 5 0'],
farm:['海田',160,'海藻農園 • 季節により食料75〜150人分、雇用22人','#abeb76','M4 19Q1 5 21 3Q21 22 4 19M3 21L16 9M9 15V9M12 12h5'],
park:['社の森',130,'桜と神社 • 近隣の幸福度が上昇','#ffb2cf','M2 4q10 3 20 0M4 10h16M7 6L5 21M17 6l2 15M12 6v4'],
lab:['研究所',420,'海洋研究 • 雇用95人、高収益・高消費電力','#b7acff','M7 3h10M9 3v7L3 20h18l-6-10V3M7 14h10'],
land:['地盤',80,'造成・隆起（最大3段）　／　調査パネルから掘り下げ可能','#cee7cd','M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5'],
link:['架線',90,'離れた島を順に選択 • 最大6区画、再選択で撤去','#9cd1ff','M3 6h18M3 18h18M6 4v16M18 4v16M12 6v12'],
remove:['撤去',0,'建物を撤去し半額回収。更地を再度選ぶと海へ','#ff8f81','M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7'],
hub:['中央駅',0,'潮見中央駅 • 電力と交通の起点']
}
const dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]
const key=(a,b)=>a+','+b, from=id=>id.split(',').map(Number), pos=id=>{let [a,b]=from(id);return [(a+b/2)*10,b*8.66]},dist=(i,j)=>{let [a,b]=from(i),[x,y]=from(j);return max(abs(a-x),abs(b-y),abs(a+b-x-y))}
function island(type,h=1){return {type,h,n:1,p:type==='home'?38:0}}
function initial(empty=false){
 let tiles={'0,0':island('hub',2)}
 if(!empty)for(let [id,type] of Object.entries({'1,0':'home','0,1':'park','-1,1':'shop','-1,0':'home','0,-1':'lab','1,-1':'shop','-2,0':'gen','-1,-1':'farm','1,1':'gen','2,-1':'home','0,2':'farm','-2,1':'park'}))tiles[id]=island(type)
 return {tiles,links:[],coins:2400,time:17.4,free:false,quest:0,seed:16}
}
const saveKey='shiomi2089-v1', hash=(x,y=0)=>{let a=sin(x*78.233+y*123.857+city.seed)*43758.545;return a-floor(a)}
let city=initial(),historyStack=[],tool='pick',first=null,selected=null,speed=1,stats={},edges=[],adj={},live={},routes=[],notify,muted=true
// Store inactive cities outside the active city so local undo stays small.
let region=0,islands=[null,null,null],histories=[[],[],[]]
function worldData(){
 const slots=islands.slice();slots[region]=city
 return {format:'shiomi-islands-1',region,islands:slots}
}
function loadWorld(data){
 if(data.format==='shiomi-islands-1'){
  if(![0,1,2].includes(data.region)||!Array.isArray(data.islands)||data.islands.length!==3||!data.islands[0]||!data.islands[data.region])throw Error()
  region=data.region;islands=data.islands.slice();city=islands[region];islands[region]=null
 }else city=data
}
try{const saved=JSON.parse(localStorage.getItem(saveKey));if(saved)loadWorld(saved)}catch{}
function toast(s){$('#toast').textContent=s;$('#toast').hidden=false;clearTimeout(notify);notify=setTimeout(()=>$('#toast').hidden=true,2800)}
function save(){try{localStorage.setItem(saveKey,JSON.stringify(worldData()))}catch{toast('自動保存できません。メニューから書き出してください')}}
function snapshot(){historyStack.push(JSON.stringify(city));if(historyStack.length>50)historyStack.shift()}
function undo(){if(!historyStack.length)return toast('戻せる操作はありません');const previous=JSON.parse(historyStack.pop())
 if(previous.format==='shiomi-islands-1'){loadWorld(previous);cameras.fill(null);histories=[[],[],[]];historyStack=[];center()}
 else {
  city=previous
  for(const field of ['permits','built'])city[field]=[...new Set([...(city[field]||[]),...islands.flatMap(v=>v?.[field]||[])])]
 }
 choose('pick');refresh();toast('直前の操作前に戻しました')}
function height(id){return 1.3+city.tiles[id].h*1.15}
function graph(){
 adj={};edges=[]
 for(let id in city.tiles)adj[id]=[]
 function join(a,b){
 if(!adj[a]||!adj[b]||adj[a].includes(b))return
 adj[a].push(b);adj[b].push(a);edges.push([a,b])
 }
 for(let id in adj){let [a,b]=from(id);for(let [x,y] of dirs.slice(0,3))join(id,key(a+x,b+y))}
 for(let l of city.links)join(...l)
}
function paths(src,limit=Infinity){
 let visited={[src]:[src]},queue=[src]
 for(let id of queue)if(visited[id].length<limit)for(let next of adj[id])if(!visited[next]&&!flood(next)){visited[next]=visited[id].concat(next);queue.push(next)}
 return visited
}
function tide(t=city.time){return .64+.61*sin(t*PI/6)+(1.53*max(0,cos((t-27)*PI/36))**12)}
function generated(n,t=city.time){return round((8+14*abs(cos(t*PI/6)))*n)}
function flood(id){return safeHeight(id)<tide()+.12}
const objectives=[
 ['住宅を4棟に増やす',4,s=>s.houses],
 ['市民250人の暮らす街',250,s=>s.pop],
 ['就業者300人を達成',300,s=>s.work],
 ['幸福度90%を達成',90,s=>s.happy],
 ['人口1000人の海上都市',1000,s=>s.pop]]
function simulate(tick=false){
 let a=city.tiles,ids=Object.keys(a),grid=paths('0,0'),s={capacity:0,extraPower:0,pop:0,work:0,houses:0,food:45,energy:region===2?36:12,load:0,parks:0,upkeep:0,rev:0,offline:0,wet:0,joy:0}
 live={};routes=[]
 for(let i of ids){
 let v=a[i],n=v.n,k=v.type,f=design(v),o=live[i]={connected:!!grid[i],jobs:0,workers:0}
 if(k==='home'){s.pop+=round(v.p);s.houses+=n;s.capacity+=f.beds*n}
 if(flood(i))s.wet++
 if(!grid[i]){s.offline++;continue}
 let output=k==='gen'?generation(v):(f?.power||0)*n
 if(k!=='gen')s.extraPower+=output
 s.rev+=(f?.rent||0)*n
 s.energy+=output;o.power=output-((f?.load??({home:3,shop:4,farm:2,lab:9,park:1}[k]||0))+(k==='home'?[0,1,0,2][season()]:0))*n;s.load+=output-o.power
 s.upkeep+=(f?.cost||{home:2,shop:3,gen:3,lab:7,farm:2,park:1}[k]||0)*n
 s.food+=(f?.food||(k==='farm'?harvest():0))*n
 if(k==='park')s.parks+=n
 o.jobs=(f?.jobs||{lab:95,shop:45,gen:8,farm:22,hub:16}[k]||0)*n
 }
 applyDistricts(s);applyPairs(s)
 let supply=min(1,s.energy/max(1,s.load)),food=min(1,s.food/max(1,s.pop))
 for(let i of ids){
 let v=a[i],o=live[i]
 if(v.type!=='home')continue
 if(!o.connected){if(tick)v.p=max(0,v.p-2);continue}
 let net=paths(i,8),left=round(v.p),parks=0
 for(let j of Object.keys(net).sort((a,b)=>net[a].length-net[b].length)){
 let len=net[j].length
 if(len>8)continue
 if((a[j].type==='park'||design(a[j])?.green)&&len<=4)parks+=a[j].n
 let job=live[j],num=min(left,max(0,floor(job.jobs*supply)-job.workers))
 if(num){routes.push({path:net[j],num});job.workers+=num;s.work+=num;left-=num;s.rev+=num*(design(a[j])?.rate||(a[j].type==='lab'?.55:.36))}
 }
 let happiness=min(100,s.bonus+(design(v).joy||0)*v.n+round(12+22*supply+22*food+min(18,parks*9)+26*(1-left/max(1,round(v.p)))))
 o.happy=happiness;s.joy+=happiness*round(v.p)
 if(tick)v.p=clamp(v.p+clamp(design(v).beds*v.n*happiness/100*supply*food-v.p,-2,3),0,v.n*design(v).beds)
 }
 s.happy=round(s.joy/max(s.pop,1));s.income=round(s.rev+s.pop*.08-s.upkeep+10)
 if(tick&&!city.free)city.coins=max(0,city.coins+s.income)
 if(tick)growBay(s)
 let q=objectives[city.quest]
 if(tick&&q&&q[2](s)>=q[1]){
 city.quest++;city.coins+=500;window.celebrate?.(q[0],city.quest)
 }
 stats=s;recordPlans(s);islandStatus();hud()
}
function hud(){
 let s=stats,q=objectives[city.quest],hour=city.time%24
 $('#date').textContent=seasons[season()]+' '+(floor(city.time/24)+1)+'日目 / '+(tide()>1.33?'高潮':hour>=6&&hour<18?'昼':'夜')
 $('#hour').textContent=String(floor(hour)).padStart(2,'0')+':'+String(floor(hour%1*60)).padStart(2,'0')
 $('#tide').textContent='潮 '+tide().toFixed(1)+'m'
 $('#cash').textContent=city.free?'∞':'¥'+city.coins.toLocaleString()
 $('#gain').textContent=city.free?'自由建築':(s.income>=0?'+':'')+s.income+'/時'
 $('#pop').textContent=s.pop;$('#jobs').textContent=s.work;$('#power').textContent=s.load+' / '+s.energy
 $('#power').className=s.load>s.energy?'bad':'';$('#mood').textContent=s.happy+'%'
 $('#chapter').textContent=q?'都市目標　0'+(city.quest+1)+'　/　05':'海上都市完成'
 $('#mission').textContent=q?q[0]:'自由に開拓しよう'
 $('#bar').value=q?min(1,q[2](s)/q[1]):1
 $('#status').textContent='食料 '+s.food+'人分　接続 '+edges.length+'区間'+(s.offline?'　未接続 '+s.offline:'')+(s.wet?'　浸水 '+s.wet:'')+(s.load>s.energy?'　⚠ 発電不足':'')+(s.pop>s.food?'　⚠ 食料不足':'')+(tide()>1.95?'　⚠ 高潮警報':'')
 window.updateCoach?.()
 if(selected&&(!$('#inspect').matches(':hover')||$('#inspect').hidden))inspect(selected)
}
function upgradeable(v){return v&&!['hub','land'].includes(v.type)}
function upgradeText(v){
 return v.n>=3?'Lv.3　増築上限':'増築　'+(city.free?'無料':'¥'+priceOf(v)*v.n)
}
function upgrade(id){
 const v=city.tiles[id]
 if(!upgradeable(v))return toast('増築する建物にカーソルを合わせてください')
 if(v.n>=3)return toast('すでに最大レベルです')
 if(!pay(priceOf(v)*v.n))return
 if(selected&&selected!==id)choose('pick')
 window.clearPin?.()
 v.n++
 refresh()
 if(selected===id)inspect(id)
 window.buildingResult?.(id,v.type,true)
}
function askDig(id){
 const v=city.tiles[id],dialog=$('#dig')
 if(!v||v.type==='hub'||v.h<1||dialog.open)return
 $('#digInfo').textContent=buildingName(v)+'（区画 '+id+'）の標高が '+height(id).toFixed(2)+' m から '+(height(id)-1.15).toFixed(2)+' m に下がり、浸水しやすくなります。'
 dialog.querySelector('form').onsubmit=e=>{
  if(e.submitter?.id!=='digOK'||city.tiles[id]!==v||v.h<1)return
  snapshot();v.h--;refresh();inspect(id)
 }
 dialog.showModal()
}
function inspect(id){
 let v=city.tiles[id];if(!v)return
 if(selected!==id)window.hideResult?.()
 selected=id;let o=live[id],k=v.type
 $('#inspect').hidden=false
 $('#inspect').innerHTML='<button id="dismiss" style="float:right">×</button><small>区画 '+id+'</small><h3>'+(districtAt(id)?visions[bay().sites.indexOf(districtAt(id))].name:buildingName(v))+'　Lv.'+v.n+'</h3><p>'+(flood(id)?'浸水中。地盤を上げて復旧':!o.connected?'中央駅への接続が必要':k==='home'?'住民 '+round(v.p)+' 人　幸福度 '+o.happy+'%':o.jobs?'就業 '+o.workers+' / '+o.jobs+'人':kinds[k][2])+'<br>標高 '+height(id).toFixed(1)+' m'+(safeHeight(id)>height(id)?'（防潮圏）':'')+'　'+(o.power||0)+' MW</p>'+(upgradeable(v)?'<button id="up" aria-keyshortcuts="U" '+(v.n>=3?'disabled':'')+'>'+upgradeText(v)+'</button>':'')
 $('#dismiss').onclick=()=>choose('pick')
 if(v.h>0&&k!=='hub'){
 let lower=document.createElement('button');lower.id='lower';lower.textContent='掘削（地盤 −1段）';lower.onclick=()=>askDig(id);$('#inspect').append(lower)}
 if(['home','shop','lab','park','gen'].includes(k)){
 let sw=document.createElement('div');sw.className='row';sw.style.marginTop='12px'
 for(let color of [0xff685a,0xffc462,0x34d1b1,0x72aaff,0xc289ff,0xf6efdc]){
 let b=document.createElement('button');b.title='街区の色を変更';b.style.cssText='background:#'+color.toString(16)+';min-height:24px;width:24px;padding:0;border:2px solid '+(v.color===color?'white':'transparent')
 b.onclick=()=>{snapshot();v.color=color;refresh();inspect(id)}
 sw.append(b)
 }
 $('#inspect').append(sw)
 }
 extras(id)
 if($('#up'))$('#up').onclick=()=>upgrade(id)
}
function pay(n){
 if(!city.free&&city.coins<n){toast('資金不足。メニューで自由建築に切り替え可能');return false}
 snapshot();if(!city.free)city.coins-=n;return true
}
function act(id){
 if(dist(id,'0,0')>22)return toast('湾の範囲外です')
 let a=city.tiles,v=a[id],oldHeight=v?height(id):null
 if(tool==='pick'){if(v)inspect(id);else choose('pick');return}
 if(tool==='link'){
 if(!v)return toast('島を選択してください')
 if(!first){first=id;return toast('接続先の島を選択')}
 let j=first;first=null
 if(dist(j,id)<2||dist(j,id)>6)return toast('2〜6区画離れた島を選択')
 let idx=city.links.findIndex(l=>l.includes(j)&&l.includes(id))
 if(idx>=0){snapshot();city.links.splice(idx,1)}
 else if(pay(90))city.links.push([j,id]);else return
 }else if(tool==='remove'){
 if(!v||v.type==='hub')return
 if(districtAt(id))return toast('名所です。「名所を育てる」で移転か休止を選べます')
 snapshot()
 if(!city.free&&!v.gift&&v.type!=='land')city.coins+=floor(priceOf(v)*v.n/2)
 if(v.type==='land'){delete a[id];city.links=city.links.filter(l=>!l.includes(id))}
 else a[id]=island('land',v.h)
 }else if(tool==='land'&&v){
 if(v.h===3)return toast('最大標高です')
 if(!pay(80))return;v.h++
 }else{
 if(v&&v.type!=='land'){choose('pick');return inspect(id)}
 const spec=forms[blueprint]
 if(spec&&(!unlocked(spec)||spec.type!==tool))return choose('pick')
 if(!pay(spec?.price??kinds[tool][1]))return
 a[id]=island(tool,v?v.h:1);a[id].gift=city.free
 if(spec)a[id].form=spec.id
 if(tool==='home')a[id].p=0
 }
 selected=null;$('#inspect').hidden=true;window.clearPin?.();refresh();if(tool!=='remove')window.buildingResult?.(id,tool,false,oldHeight);chime(tool==='remove'?160:440)
}
function refresh(){window.hideResult?.();graph();simulate();rebuild();save()}
function choose(k,keepResult=false){
 window.clearPin?.()
 if(!keepResult)window.hideResult?.()
 window.resetPlan?.();tool=k;first=selected=null;$('#inspect').hidden=true
 document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===k))
 $('#hint').textContent=k==='pick'?(innerWidth<750?'島をタップして増築　·　2本指でズーム・回転':'建物にカーソルを合わせて U で増築　·　ドラッグで移動　·　右ドラッグで旋回'):kinds[k][2]
}
function svg(d){return '<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'}
for(let [k,[name,cost,desc,color,icon]] of Object.entries(kinds)){
 if(k==='hub')continue
 let b=document.createElement('button');b.dataset.tool=k;b.title=desc;b.style.setProperty('--icon',color)
 b.innerHTML=svg(icon)+'<span>'+name+'</span><small>'+(cost?'¥'+cost:k==='remove'?'回収':'詳細')+'</small>';b.onclick=()=>selectTool(k);$('#tools').append(b)
}
choose('pick')
let ctx
function chime(f){if(muted)return;let o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.09,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.7);o.start();o.stop(ctx.currentTime+.8)}
function setSpeed(n){if(n)window.started?.();speed=n;window.updateCoach?.();document.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('on',+b.dataset.speed===n))}
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>setSpeed(+b.dataset.speed))
$('#close').onclick=()=>$('dialog').close()
function modeButton(){$('#free').textContent=city.free?'都市運営に切替':'自由建築に切替'}
$('#free').onclick=()=>{snapshot();city.free=!city.free;choose('pick');modeButton();simulate();save();$('dialog').close()}
function reset(v){snapshot();city=v;choose('pick');refresh();center();$('dialog').close();toast('街を変更しました。Zで元に戻せます')}
$('#new').onclick=()=>{let v=initial(true);v.seed=floor(Math.random()*1e6);for(let i=0;i<38;i++){let a=floor(Math.random()*17)-8,b=floor(Math.random()*17)-8;if(dist(key(a,b),'0,0')>2)v.tiles[key(a,b)]=island(Math.random()<.45?'park':'land',floor(Math.random()*3))}reset(v)}
$('#empty').onclick=()=>reset(initial(true));$('#restore').onclick=()=>reset(region?pioneer(region):initial())
$('#export').onclick=()=>{let a=document.createElement('a');a.download='shiomi.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(worldData())],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('#import').onclick=()=>$('#file').click()
function validateCity(v){
 let valid=i=>typeof i==='string'&&/^-?\d{1,2},-?\d{1,2}$/.test(i)&&dist(i,'0,0')<=22
 if(v.tiles['0,0'].type!=='hub'||!Number.isInteger(v.quest)||v.quest<0||v.quest>5||![v.coins,v.time,v.seed].every(n=>Number.isFinite(n)&&n>=0&&n<1e12)||!Array.isArray(v.links)||v.links.length>4000)throw Error()
 for(let [i,o] of Object.entries(v.tiles))if(!valid(i)||(o.color!==undefined&&(!Number.isInteger(o.color)||o.color<0||o.color>0xffffff))||!['home','shop','hub','gen','lab','farm','park','land'].includes(o.type)||![1,2,3].includes(o.n)||![0,1,2,3].includes(o.h)||!Number.isFinite(o.p)||o.p<0||o.p>330)throw Error()
 for(let l of v.links)if(!Array.isArray(l)||l.length!==2||!l.every(i=>valid(i)&&v.tiles[i]))throw Error()
 validatePlans(v);validateBay(v)
 if(v.routeOpen!==undefined&&typeof v.routeOpen!=='boolean')throw Error()
}
function importWorld(data){
 if(data.format!=='shiomi-islands-1'){validateCity(data);reset(data);return}
 if(!Array.isArray(data.islands)||data.islands.length!==3||![0,1,2].includes(data.region)||!data.islands[0]||!data.islands[data.region])throw Error()
 for(const v of data.islands)if(v!==null)validateCity(v)
 const before=JSON.stringify(worldData())
 loadWorld(data);cameras.fill(null);histories=[[],[],[]];historyStack=[before]
 choose('pick');refresh();center();$('dialog').close();toast('島を読み込みました。Zで元に戻せます')
}
$('#file').onchange=async e=>{
 try{
 let f=e.target.files[0];if(f.size>2500000)throw Error()
 importWorld(JSON.parse(await f.text()))
 }catch{toast('保存データを読み込めません');$('dialog').close()}
 e.target.value=''
}
