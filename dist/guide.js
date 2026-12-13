'use strict'
const panel=document.createElement('dialog')
panel.id='report';document.body.append(panel)
const pin=$('#pin'),lead=$('#lead'),why=$('#why'),next=$('#next')
let tip=null,mark=null,firstVisit=true,viewBefore=null
let moving=null,recentBuild=null,resultTimer
try{firstVisit=!localStorage.getItem('shiomi-intro-2')}catch{}
function started(){
 firstVisit=false
 try{localStorage.setItem('shiomi-intro-2','yes')}catch{}
}
function clearPin(){
 stopMove()
 mark=null;pin.hidden=true
 document.querySelectorAll('.suggest').forEach(b=>b.classList.remove('suggest'))
}
function placeFor(k){
 let options=new Set()
 for(let [id,o] of Object.entries(live)){
 if(!o.connected)continue
 let [a,b]=from(id)
 for(let [x,y] of dirs){
 let j=key(a+x,b+y)
 if(!city.tiles[j]&&dist(j,'0,0')<=22)options.add(j)
 }}
 let score=id=>{
 let [x,z]=pos(id)
 return hypot(x-19,z-12)+dist(id,'0,0')*2
 }
 return [...options].sort((a,b)=>score(a)-score(b))[0]
}
function checkCity(){
 let s=stats,ids=Object.keys(city.tiles),alerts=[],plans=[]
 function add(group,level,title,body,action,k,id){group.push({level,title,body,action,k,id})}
 let wet=ids.filter(i=>flood(i)),dry=ids.filter(i=>!flood(i)&&!live[i].connected)
 let priority=i=>['gen','home','farm','shop','lab','park','land'].indexOf(city.tiles[i].type)
 let risk=ids.filter(i=>!flood(i)&&safeHeight(i)<2.91).sort((a,b)=>priority(a)-priority(b))
 let gens=ids.filter(i=>live[i].connected&&city.tiles[i].type==='gen')
 let surge=0,shortage=0,low=Infinity,peak=0
 for(let j=1;j<=120;j++){
 let t=city.time+j/12,H=tide(t)+.12
 peak=max(peak,H)
 if(!surge&&risk.some(i=>safeHeight(i)<H))surge=j
 if(j<=72){
 let watts=(region===2?36:12)+s.reserve+s.extraPower+gens.reduce((sum,i)=>sum+generation(city.tiles[i],t),0)
 low=min(low,watts)
 if(!shortage&&watts<s.load)shortage=j
 }}
 let clock=j=>{let m=Math.floor((city.time+j/12)*60)%1440;return (m/60|0)+'時'+String(m%60).padStart(2,'0')+'分頃'}
 let danger=risk.filter(i=>safeHeight(i)<peak)
 if(wet.length)add(alerts,'danger',wet.length+'島が浸水中','浸水した島は稼働を停止します。地盤を上げるか、潮が引くのを待ちましょう。','浸水した島をかさ上げ','land',wet.sort((a,b)=>priority(a)-priority(b))[0])
 if(dry.length&&!wet.length){
 let pair
 for(let i of dry){
 let j=ids.find(j=>live[j].connected&&dist(i,j)<=6)
 if(j){pair=[i,j];break}
 }
 add(alerts,'danger',dry.length+'島が孤立','中央駅とつながらず、施設が停止しています。'+(pair?'「架線」で2島を結びましょう。':'間に島を造って歩道をつなぎましょう。'),pair?'架線でつなぐ':'地盤を選ぶ',pair?'link':'land',pair)
 }
 if(s.load>s.energy)add(alerts,'danger','電力が '+(s.load-s.energy)+' MW 不足','働ける人数と幸福度が下がります。潮力発電を増やしましょう。','潮力の建設候補を見る','gen')
 if(s.pop>s.food)add(alerts,'danger','食料が '+(s.pop-s.food)+'人分不足','幸福度が下がり、住民が減りやすくなります。海田1区画で'+harvest()+'人分を生産できます。','海田の建設候補を見る','farm')
 if(surge&&!wet.length)add(alerts,'warn',clock(surge)+'に浸水の恐れ','今後10時間で低い島が最大'+danger.length+'か所浸水します。発電所や住宅を優先して地盤を上げましょう。','低い島をかさ上げ','land',danger[0])
 if(shortage&&s.load<=s.energy)add(alerts,'warn',clock(shortage)+'に電力不足の恐れ','潮が弱まると発電量は最低'+low+' MW。使用量は'+s.load+' MWです。潮力を増やすと不足に備えられます。','潮力の建設候補を見る','gen')
 if(!city.free&&s.income<0)add(alerts,'warn','毎時 ¥'+(-s.income)+' の赤字','資金が尽きると建設できません。配送機で光の柱まで飛ぶと1件 ¥120 です。','配送機に乗る','fly')
 if(s.pop>s.work)add(plans,'','働き先を増やそう','未就業は'+(s.pop-s.work)+'人。住宅から7区間以内に商店を建てると45人分の仕事ができます。','商店の候補を見る','shop')
 if(s.capacity>s.food)add(plans,'','入居に備えて食料を増やす','今の食料は'+s.food+'人分。海田を追加すると'+harvest()+'人分増えます。','海田の候補を見る','farm')
 if(city.quest===3&&s.happy<90)add(plans,'','住宅の近くに桜を','住宅から3区間以内の社の森で幸福度が上がります。','社の森の候補を見る','park')
 let home={level:'',title:s.houses?'まずは住宅をあと'+max(1,4-s.houses)+'棟':'中央駅の隣に住宅を建てよう',body:'海に住宅を建てて市民を迎えましょう。島を隣り合わせると歩道で自動接続されます。',action:'住宅の候補を見る',k:'home'}
 if(s.capacity<250&&city.quest===1&&!plans.length)add(plans,'','250人分の住宅を用意','今の定員は'+s.capacity+'人。住宅を増やすか、既存の住宅を増築しましょう。','住宅の候補を見る','home')
 let regular={...home,title:'市民を増やそう',body:'集合住宅は1棟分で定員60人です。空きがあれば時間を進めて入居を待ちましょう。'}
 let firstHome=!city.quest&&s.houses<4
 let advice=alerts.find(a=>a.level==='danger')||(firstHome?home:null)||alerts.find(a=>a.k==='gen'||(surge&&surge<24))||alerts[0]||plans[0]||regular
 return {alerts,advice,danger,wet}
}
let diagnosis
function updateCoach(){
 diagnosis=checkCity()
 let {alerts,advice}=diagnosis
 if(mark&&(mark.k!==tool||!validMark()))clearPin()
 if(mark)advice={title:mark.k==='link'?'鉄道で島をつなぐ':'候補地を確認',body:'地図の水色のボタンで実行します。別の場所を選ぶか「調査」で解除できます。',action:'候補を解除',k:'cancel'}
 tip=advice
 $('#coach').hidden=false
 let q=objectives[city.quest],done=q&&q[2](stats)>=q[1]
 $('#chapter').textContent=(speed?'':'Ⅱ 停止中　')+(q?'目標 '+(city.quest+1)+'/5　'+min(q[2](stats),q[1])+' / '+q[1]:'全目標達成')
 $('#status').textContent='食料 '+stats.food+'人分　'+(q?'達成で ¥500':'接続 '+edges.length+'区間')
 let near=q&&!done&&q[2](stats)>=q[1]*.75
 $('#bar').classList.toggle('near',!!near);$('#status').classList.toggle('nearText',!!near)
 if(near)$('#status').textContent='あと '+(q[1]-q[2](stats))+['棟','人','人','%','人'][city.quest]+' で ¥500　食料 '+stats.food+'人分'
 $('#coach').className=advice.level||''
 lead.textContent=advice.title;why.textContent=advice.body;next.textContent=advice.action
 if(!mark&&done&&!alerts.some(a=>a.level==='danger')){
 lead.textContent='目標に到達！';why.textContent='次の正時に条件を満たしていれば報酬を獲得できます。'
 next.textContent=speed?'街の診断を開く':'時間を進めて確認';tip={k:speed?'report':'play'}
 }else if(!mark&&firstVisit&&!speed)why.textContent='時間は停止中です。'+advice.body
 $('#risks').textContent=alerts.length?'街の診断　⚠ '+alerts.length+'件'+(alerts[0].level==='danger'?'・要対応':'・注意'):'街の診断・遊び方'
 $('#risks').className=alerts[0]?.level||''
 bayHud()
 document.querySelectorAll('.suggest').forEach(b=>b.classList.remove('suggest'))
 document.querySelector('[data-tool="'+(mark?.k||tip.k)+'"]')?.classList.add('suggest')
}
function validMark(){
 if(!mark)return false
 if(mark.k==='link')return mark.pair.every(i=>city.tiles[i])
 if(mark.k==='land')return !!city.tiles[mark.id]&&city.tiles[mark.id].h<3
 return !city.tiles[mark.id]
}
function suggest(a){
 if(!a)return
 if(a.k==='report')return report()
 if(a.k==='play'){started();setSpeed(1);return}
 if(a.k==='fly'){started();fly();return}
 if(a.k==='cancel'){if(viewBefore)$('#prior').click();else choose('pick');updateCoach();return}
 let k=a.k,id=Array.isArray(a.id)?a.id[0]:a.id||placeFor(k)
 choose(k)
 if(k==='land'&&!a.id||!id)return
 if(!city.free&&city.coins<kinds[k][1])return toast('資金不足。配送で稼ぐか、設定で自由建築に切り替えられます')
 viewBefore??=currentView();mark={k,id,pair:a.id}
 hideResult()
 let [x,z]=pos(id);moveView({target:vec(x,innerWidth<760&&innerHeight>620?9:3,z),pitch:.79,radius:innerWidth<760?47:51,yaw})
 pin.textContent=(k==='land'?'1段上げる':k==='link'?'接続する':kinds[k][0]+'を建てる')+(city.free?'':'　¥'+kinds[k][1])
 updateCoach()
}
pin.onclick=()=>{
 if(!validMark())return
 let {id,k,pair}=mark
 if(k==='link')first=pair[1]
 act(id);choose('pick',true);updateCoach()
}
next.onclick=()=>suggest(tip)
const quickUp=$('#quickUp')
function quickTarget(){
 if(flying||ride||moving||mark||first||tool==='remove'||tool==='link'||tool==='land')return null
 const id=selected||recentBuild
 return id&&upgradeable(city.tiles[id])?id:null
}
quickUp.onclick=()=>{
 const id=quickTarget()
 if(id&&quickUp.dataset.id===id)upgrade(id)
}
function drawUpgrade(){
 const id=quickTarget()
 if(!id){quickUp.hidden=true;return}
 const v=city.tiles[id],[x,z]=pos(id),p=vec(x,height(id),z).project(camera)
 const px=(p.x+1)*innerWidth/2,py=(1-p.y)*innerHeight/2
 if(p.z>1||p.z< -1||px<0||px>innerWidth||py<0||py>innerHeight){quickUp.hidden=true;return}
 const label=upgradeText(v)
 if(quickUp.dataset.id!==id||quickUp.dataset.label!==label){
  quickUp.dataset.id=id;quickUp.dataset.label=label
  quickUp.disabled=v.n>=3
  quickUp.innerHTML=label+(v.n>=3?'':' <kbd>U</kbd>')
  quickUp.title=buildingName(v)+'（'+id+'） '+label
 }
 quickUp.style.left=clamp(px,78,innerWidth-78)+'px'
 quickUp.style.top=clamp(py+24,innerWidth<760?134:94,innerHeight-174)+'px'
 quickUp.hidden=false
}
function drawCoach(){
 drawUpgrade()
 pin.hidden=true
 if(!mark||flying||ride||moving||!validMark())return
 let [x,z]=pos(mark.id),p=vec(x,city.tiles[mark.id]?height(mark.id):tide(),z).project(camera)
 if(abs(p.x)>.92||abs(p.y)>.9||p.z>1)return
 pin.hidden=false
 pin.style.left=clamp((p.x+1)*innerWidth/2,98,innerWidth-98)+'px'
 pin.style.top=clamp((1-p.y)*innerHeight/2,110,innerHeight-100)+'px'
}
function report(){
 updateCoach()
 panel.innerHTML='<button style="float:right" id="back">戻る</button><h2>街の診断</h2><p>確認中は時間が止まります。水位は10時間先、潮力は今の設備で6時間先まで予測しています。</p>'
 $('#back').onclick=()=>panel.close()
 for(let a of diagnosis.alerts){
 let row=document.createElement('div');row.className='entry'
 row.innerHTML='<h3 style="color:'+(a.level==='danger'?'#ff9383':'#ffcb80')+'">'+a.title+'</h3><p>'+a.body+'</p><button>'+a.action+'</button>'
 row.querySelector('button').onclick=()=>{panel.close();suggest(a)}
 panel.append(row)
 }
 let text=document.createElement('div')
 text.innerHTML=(diagnosis.alerts.length?'':'<p>現在、警告はありません。</p>')+
 '<h3>街の育て方</h3><p>住宅 → 潮力 → 海田 → 商店の順で増やしましょう。住宅を増築しても目標に数えられます。建築図鑑（B）で新築の条件を確認できます。基本の建物をLv.3まで育てて調査すると、解放前でもその場で進化できます。時間を進めると毎時、人口と収支が変わります。</p>'+
 '<h3>危険の見分け方</h3><p>赤は発生中、黄色は注意。使用電力が発電量を超えると就業者が減り、食料や電力が不足すると住民も減りやすくなります。</p>'+
 '<p>浸水すると接続が途切れます。標高が潮位より12cm以上高ければ安全です。通常の島は地盤を1段上げると最大の高潮にも耐えます。孤立した島は「架線」で2〜6区画離れた接続済みの島と結びます。</p>'+
 '<p>お金が尽きてもゲームは続きます。右の紙飛行機で配達するか、メニューで自由建築に切り替えられます。間違えたら右の戻すボタンか Z キーで取り消せます。</p><button id="continueTime">'+(speed?'時間を止めて対策する':'時間を進める')+'</button>'
 panel.append(text);$('#continueTime').onclick=()=>{started();setSpeed(speed?0:1);panel.close()}
 panel.showModal();panel.scrollTop=0
}
$('#risks').onclick=report
document.addEventListener('click',e=>{if(e.target.closest('[data-speed]'))started();if(e.target.closest('[data-tool]'))updateCoach()})
if(firstVisit)setSpeed(0)
updateCoach()

let prizeTimer,prizeFrame
function celebrate(name,n){
 let card=$('#reward')
 clearTimeout(prizeTimer);cancelAnimationFrame(prizeFrame)
 card.hidden=false
 $('#reward small').textContent='★　'+(n===5?'全目標クリア':'目標達成　'+n+' / 5')+'　★'
 $('#reward h2').textContent=name
 $('#reward div').textContent=objectives[n]?'次の目標　'+objectives[n][0]:'海上都市完成！ 引き続き自由に遊べます'
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 if(!calm)festival=0
 let start=performance.now()
 function count(now){
 let p=calm?1:clamp((now-start)/740,0,1)
 $('#reward strong').textContent='＋ ¥'+round(500*(1-(1-p)**3))
 if(p<1)prizeFrame=requestAnimationFrame(count)
 }
 count(start)
 if(!muted)[523,659,784,1047,1319].forEach((f,i)=>setTimeout(()=>chime(f),110*i))
 prizeTimer=setTimeout(()=>card.hidden=true,4200)
}




function guidedId(){return mark?.id||recentBuild}



function currentView(){return {target:target.clone(),pitch,radius,yaw}}
function stopMove(){moving=null}
function moveView(end){
 moving={from:currentView(),end,elapsed:0}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)advanceView(1)
}
function advanceView(dt){
 if(!moving)return
 moving.elapsed+=dt
 let {from,end,elapsed}=moving,t=min(elapsed/.82,1),u=t*t*(3-2*t)
 target.lerpVectors(from.target,end.target,u)
 pitch=from.pitch+(end.pitch-from.pitch)*u
 radius=from.radius+(end.radius-from.radius)*u
 yaw=from.yaw+Math.atan2(sin(end.yaw-from.yaw),cos(end.yaw-from.yaw))*u
 if(t===1)stopMove()
}
function hideResult(){
 clearTimeout(resultTimer);recentBuild=null
 $('#built').hidden=true;$('#prior').hidden=!viewBefore;$('#buildInfo').hidden=!viewBefore
}
function resetFocus(){stopMove();viewBefore=null;hideResult()}
$('#prior').onclick=()=>{
 let previous=viewBefore
 choose('pick');resetFocus();updateCoach()
 if(previous)moveView(previous)
}
function buildingResult(id,k,levelUp=false,oldHeight=null){
 stopMove();hideResult()
 let v=city.tiles[id],name=k===v.type?buildingName(v):kinds[k][0],o=live[id]
 let details={home:'定員 ＋60人',shop:'雇用枠 ＋45人',farm:'食料 ＋'+harvest()+'人分',lab:'雇用枠 ＋95人',gen:'発電能力 ＋8〜22 MW',park:'近くの住宅の幸福度を支援',link:'中央駅までの接続を更新'}
 let title=levelUp?name+'を増築　Lv.'+(v.n-1)+' → '+v.n:name+'を建設'
 let effect=v.form&&v.type===k?design(v).effect:details[k]
 if(o.pair)effect+='　◆ '+o.pair[2]
 if(levelUp&&v.n===3&&!v.form&&!districtAt(id))effect+='　調査で進化できます'
 if(k==='land'){
 title=oldHeight===null?'浮島を造成':'地盤をかさ上げ'
 effect='標高 '+(oldHeight===null?'':oldHeight.toFixed(2)+' → ')+height(id).toFixed(2)+' m'
 }else if(k==='link'){title='架線を更新';effect=o.connected?'中央駅に接続済み':'中央駅に未接続'}
 if(!o.connected&&k!=='link')effect+='（'+(flood(id)?'浸水中':'未接続')+'）'
 let label=document.createElement('strong');label.textContent='✓ '+title
 $('#built').replaceChildren(label,effect)
 $('#built').hidden=false;$('#buildInfo').hidden=false
 recentBuild=id
 resultTimer=setTimeout(hideResult,6000)
}
