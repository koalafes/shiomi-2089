'use strict'
// Keep type as the service category so older districts and transport still work.
const categories={home:'住宅',shop:'商業',gen:'発電',farm:'食料',park:'観光',lab:'研究・産業'}
const forms={}
function plan(type,id,name,price,effect,values={},goal='',test=null){
 forms[id]={type,id,name,price,effect,...values,goal,test,index:Object.keys(forms).length}
}
plan('home','home','集合住宅',180,'定員60人',{beds:60})
plan('home','tower','超高層マンション',550,'定員110人',{beds:110,load:6},'人口 250人',s=>s.pop>=250)
plan('home','villa','海上高級別荘',460,'定員60人・家賃 ＋¥12/時',{beds:60,rent:12,load:4},'人口150人で幸福度90%',s=>s.pop>=150&&s.happy>=90)
plan('home','retro','昭和の長屋',310,'定員65人・住民の幸福度 ＋8',{beds:65,joy:8},'住宅 4棟分',s=>s.houses>=4)
plan('shop','shop','商店街',220,'雇用45人',{jobs:45})
plan('shop','mall','百貨店',560,'雇用105人',{jobs:105,load:9},'人口 300人',s=>s.pop>=300)
plan('shop','neon','電脳街',630,'雇用78人・賃金収入増',{jobs:78,rate:.67,load:8},'就業者 200人',s=>s.work>=200)
plan('shop','market','海鮮市場',350,'雇用52人・食料30人分',{jobs:52,food:30},'食料 300人分',s=>s.food>=300)
plan('gen','gen','潮力発電',240,'潮に応じて 8〜22 MW',{jobs:8})
plan('gen','wind','洋上風力発電',370,'風に応じて 15〜25 MW',{jobs:10},'稼働中の発電所 3か所',(s,c)=>c.gen>=3)
plan('gen','solar','海上太陽光発電',300,'昼間最大 36 MW・夜間 0',{jobs:4},'人口 160人',s=>s.pop>=160)
plan('gen','fusion','核融合発電所',1250,'常時 68 MW・維持費 ¥20/時',{jobs:38,cost:20},'人口600人と研究・産業 2か所',(s,c)=>s.pop>=600&&c.lab>=2)
plan('farm','farm','海田',160,'季節に応じて食料75〜150人分',{jobs:22})
plan('farm','factory','植物工場',490,'食料210人分・雇用30人',{food:210,jobs:30,load:10},'発電量 70 MW',s=>s.energy>=70)
plan('farm','fish','養殖場',320,'食料135人分・雇用28人',{food:135,jobs:28,load:3},'稼働中の食料施設 3か所',(s,c)=>c.farm>=3)
plan('farm','garden','空中農園',610,'食料155人分・周囲に公園効果',{food:155,jobs:25,green:true,load:6},'幸福度95%と人口250人',s=>s.happy>=95&&s.pop>=250)
plan('park','park','社の森',130,'周辺の住宅に幸福度 ＋9')
plan('park','aquarium','水族館',550,'雇用50人・観光収入 ¥10/時',{jobs:50,rent:10,load:6},'食料 450人分',s=>s.food>=450)
plan('park','wheel','海上大観覧車',680,'雇用25人・観光収入 ¥18/時',{jobs:25,rent:18,load:5},'人口 420人',s=>s.pop>=420)
plan('park','inn','温泉旅館',400,'雇用36人・観光収入 ¥7/時',{jobs:36,rent:7,load:3},'稼働中の観光施設 3か所',(s,c)=>c.park>=3)
plan('lab','lab','海洋研究所',420,'雇用95人・高収入',{jobs:95})
plan('lab','robot','ロボット工場',850,'雇用145人・高収入',{jobs:145,load:14},'稼働中の研究・産業 3か所',(s,c)=>c.lab>=3)
plan('lab','space','宇宙港',1480,'雇用180人・輸出収入 ¥30/時',{jobs:180,load:24,rent:30},'架線 3本と人口500人',s=>city.links.length>=3&&s.pop>=500)
plan('lab','deep','海底研究基地',720,'雇用105人・常時 12 MW 発電',{jobs:105,power:12,load:5},'人口 350人',s=>s.pop>=350)
const partnerships=[
 ['park','inn','温泉観光街','街の幸福度 ＋4',{joy:4}],
 ['fish','market','潮見ブランド魚','食料 ＋90人分',{food:90}],
 ['neon','robot','未来産業都市','発電量 ＋24 MW',{energy:24}],
 ['wheel','aquarium','海上リゾート','観光収入 ＋¥45/時',{rent:45}]
]
const formKey=v=>v.form||v.type
const design=v=>forms[formKey(v)]
const buildingName=v=>design(v)?.name||kinds[v.type][0]
const priceOf=v=>design(v)?.price??kinds[v.type][1]
const catalog=$('#catalog'),library=$('#library')
const tray=$('#plans')
function closePlans(){
 if(tray.hidden)return
 const current=$('#tools [aria-expanded="true"]')
 if(current)current.setAttribute('aria-expanded','false')
 tray.hidden=true
}
function planCost(f){return city.free?'無料':'¥'+f.price.toLocaleString()}
function selectPlan(f){
 if(!unlocked(f))return toast('解放条件　'+f.goal)
 if(!city.free&&city.coins<f.price)return toast('資金不足　あと ¥'+Math.ceil(f.price-city.coins))
 choose(f.type)
 blueprint=f.test?f.id:null
 const active=$('[data-tool="'+f.type+'"]')
 if(blueprint){
  active.classList.add('variant')
  active.querySelector('span').textContent=f.name
  active.querySelector('small').textContent=planCost(f)
  active.title=f.effect
 }
 active.scrollIntoView({block:'nearest',inline:'nearest'})
 $('#hint').textContent=f.name+'　'+planCost(f)+'　・　'+f.effect
 updateCoach()
}
function updatePlans(){
 if(tray.hidden)return
 for(const button of tray.children){
  const f=forms[button.dataset.plan],locked=!unlocked(f)
  const short=!locked&&!city.free&&city.coins<f.price
  const info=locked?'解放　'+f.goal:short?'資金不足　'+planCost(f):planCost(f)
  if(button.querySelector('small').textContent===info)continue
  button.querySelector('small').textContent=info
  button.classList.toggle('locked',locked)
  button.setAttribute('aria-disabled',String(locked||short))
  button.title=locked?'解放条件　'+f.goal:f.effect
 }
}
function selectTool(k){
 if(!Object.hasOwn(categories,k))return choose(k)
 if(tool===k&&!tray.hidden){closePlans();return}
 if(tool!==k||!blueprint)choose(k)
 else hideResult()
 category=k
 const active=$('[data-tool="'+k+'"]')
 active.setAttribute('aria-expanded','true')
 active.scrollIntoView({block:'nearest',inline:'nearest'})
 tray.setAttribute('aria-label',categories[k]+'の建物')
 tray.replaceChildren()
 for(const f of Object.values(forms)){
  if(f.type!==k)continue
  const button=document.createElement('button')
  button.dataset.plan=f.id
  button.setAttribute('aria-pressed',String(f.id===(blueprint||k)))
  button.innerHTML='<span class="mini" style="--col:'+f.index%4+';--row:'+floor(f.index/4)+'"></span><span><strong>'+f.name+'</strong><small></small></span>'
  button.onclick=()=>selectPlan(f)
  tray.append(button)
 }
 tray.hidden=false;updatePlans()
}
for(const key of Object.keys(categories)){
 const b=$('[data-tool="'+key+'"]')
 b.setAttribute('aria-controls','plans')
 b.setAttribute('aria-expanded','false')
}
document.addEventListener('pointerdown',e=>{
 if(!tray.hidden&&!e.target.closest('#plans,[data-tool]'))closePlans()
})
window.resetPlan=()=>{
 closePlans()
 if(blueprint){
  const k=forms[blueprint].type,b=$('[data-tool="'+k+'"]')
  b.classList.remove('variant')
  b.querySelector('span').textContent=kinds[k][0];b.querySelector('small').textContent='¥'+kinds[k][1]
  b.title=kinds[k][2]
 }
 blueprint=null
}
let blueprint=null,category='home'
function unlocked(f){return city.free||!f.test||city.permits?.includes(f.id)}
function validatePlans(v){
 for(const field of ['permits','built'])if(v[field]!==undefined&&(!Array.isArray(v[field])||v[field].length>24||!v[field].every(id=>typeof id==='string'&&Object.hasOwn(forms,id))))throw Error()
 for(let tile of Object.values(v.tiles)){
  if(tile.form!==undefined&&(!forms[tile.form]?.test||typeof tile.form!=='string'||!Object.hasOwn(forms,tile.form)||design(tile).type!==tile.type))throw Error()
  if(tile.p>(design(tile)?.beds||60)*tile.n)throw Error()
 }
}
function generation(v,t=city.time){
 if(v.form==='solar')return round(max(0,sin((t%24-6)*PI/12))*36*v.n)
 if(v.form==='wind')return round((20+5*cos(t*.67))*v.n)
 if(v.form==='fusion')return 68*v.n
 return generated(v.n,t)
}
function recordPlans(s){
 const prior=city.built?.length||0
 const count={},newly=[],owned=new Set(city.built)
 for(const [id,v] of Object.entries(city.tiles)){
  if(!design(v))continue
  owned.add(formKey(v))
  if(live[id].connected)count[v.type]=(count[v.type]||0)+1
 }
 city.built=[...owned]
 if(window.celebrate&&prior&&prior<owned.size&&[12,18,24].includes(owned.size)){
  const achievement=owned.size===24?'建築図鑑コンプリート！':'建築図鑑　'+owned.size+' / 24 達成'
  logBay(achievement);toast(achievement)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)festival=0
 }
 city.permits??=[]
 if(!city.free)for(const f of Object.values(forms))if(!unlocked(f)&&f.test(s,count)){
  city.permits.push(f.id);newly.push(f.name)
 }
 if(newly.length){
  const note='建築解放　'+newly.join('・')
  logBay(note);toast(note);save()
  library.classList.add('discovery')
  category=forms[city.permits.at(-1)].type
 }
 library.querySelector('small').textContent='解放 '+Object.values(forms).filter(unlocked).length+'/24'
 if(blueprint&&!unlocked(forms[blueprint]))choose('pick')
 updatePlans()
}
function partnership(a,b){
 if(dist(a,b)!==1)return
 const ids=[formKey(city.tiles[a]),formKey(city.tiles[b])]
 return partnerships.find(([u,v])=>ids.includes(u)&&ids.includes(v))
}
function applyPairs(s){
 s.pairs=[]
 for(const [a,b] of edges){
  if(!live[a].connected||!live[b].connected)continue
  const pair=partnership(a,b)
  if(!pair)continue
  live[a].pair=live[b].pair=pair
  if(s.pairs.includes(pair))continue
  s.pairs.push(pair)
  const bonus=pair[4]
  s.food+=bonus.food||0;s.energy+=bonus.energy||0;s.extraPower+=bonus.energy||0;s.bonus+=bonus.joy||0;s.rev+=bonus.rent||0
 }
}
function branchPrice(v,f){return 4*(f.price-priceOf(v))}
function remodel(id,f){
 const v=city.tiles[id]
 if(!v||v.n!==3||v.form||districtAt(id)||v.type!==f.type||!f.test)return
 if(!pay(branchPrice(v,f)))return
 v.form=f.id
 catalog.close();refresh();inspect(id);chime(880);toast(f.name+' に進化しました')
}
function showCatalog(type=category,id=null){
 closePlans()
 const v=id&&city.tiles[id],branch=!!v
 if(!branch)library.classList.remove('discovery')
 category=type
 const list=Object.values(forms).filter(f=>f.type===type&&(!branch||f.test))
 $('#libraryTitle').textContent=branch?buildingName(v)+' の進化先':'建築図鑑'
 $('#collection').textContent=branch?'Lv.3を維持して改築。新築の解放前でも選べます。':'建設済み '+city.built.length+' / 24　・　連携 '+stats.pairs.length+' / 4'
 const tabs=$('#categories');tabs.replaceChildren();tabs.hidden=branch
 if(!branch)for(const [key,title] of Object.entries(categories)){
  const tab=document.createElement('button')
  tab.textContent=title;tab.classList.toggle('on',key===type)
  tab.onclick=()=>showCatalog(key);tabs.append(tab)
 }
 const cards=$('#cards');cards.replaceChildren()
 for(const f of list){
  const locked=!branch&&!unlocked(f),amount=branch?branchPrice(v,f):f.price
  const pair=partnerships.find(p=>p.slice(0,2).includes(f.id))
  const match=pair?forms[pair[0]===f.id?pair[1]:pair[0]].name:null
  const card=document.createElement('button')
  card.dataset.form=f.id
  card.disabled=locked||(!city.free&&city.coins<amount)
  const cost=city.free?'無料':'¥'+amount.toLocaleString()
  card.innerHTML='<span class="mini" style="--col:'+f.index%4+';--row:'+floor(f.index/4)+'"></span><span class="sheet"><strong>'+f.name+'</strong><small>'+f.effect+'</small><small>'+(f.load??({home:3,shop:4,gen:0,farm:2,park:1,lab:9}[type]))+' MW 消費'+(type==='home'?' ＋季節分':'')+'</small>'+
  (pair?'<span class="match">'+(stats.pairs.includes(pair)?'◆ 発動中　':'')+match+' と隣接<br>'+pair[2]+' · '+pair[3]+'</span>':'')+
  '<span class="offer">'+(locked?'解放条件　'+f.goal:card.disabled?'資金不足　'+cost:(branch?'進化する　':'建てる　')+cost)+'</span></span>'+
  (city.built.includes(f.id)?'<span class="owned">建設済</span>':'')
  card.onclick=()=>{
   if(branch)return remodel(id,f)
   catalog.close();selectPlan(f)
  }
  cards.append(card)
 }
 $('#catalogNote').textContent=branch?'費用はLv.3までの建築費の差額。進化後すぐなら Z で戻せます。':'基本の建物は Lv.3 で調査すると3方向に進化できます（名所を除く）。連携は隣り合う稼働施設で発動し、同じ効果は街に1回です。'
 if(!catalog.open)catalog.showModal()
 catalog.scrollTop=0
}
library.onclick=()=>showCatalog()
$('#libraryClose').onclick=()=>catalog.close()
function extras(id){
 const v=city.tiles[id],f=design(v),o=live[id]
 if(!f)return
 const wrap=document.createElement('div')
 wrap.className='features'
 if(v.n===3&&!v.form&&!districtAt(id)){
  const b=document.createElement('button');b.textContent='進化先を選ぶ';b.id='evolve'
  b.onclick=()=>showCatalog(v.type,id);wrap.append(b)
 }
 const desc=document.createElement('p')
 desc.textContent=f.effect+' × '+v.n+(o.pair?'　◆ '+o.pair[2]+'　'+o.pair[3]:'')
 wrap.append(desc);$('#inspect').append(wrap)
}
