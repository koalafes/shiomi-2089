'use strict'
// A district belongs to the city, not to a particular save slot or building.
const visions=[
 {name:'星海庭園',type:'farm',color:'#79f4d2',cost:480,near:['park','farm'],theme:'海を残す街',text:'海田を海上庭園に。外海を残すほど育ち、光るマンタが湾を泳ぎ始めます。',rule:'隣の空いた海と社の森・海田',paths:['養殖の森','癒やしの海'],styles:['食料をさらに＋80人分 × 段階','市全体の幸福度＋4 × 段階']},
 {name:'灯ノ輪夜市',type:'shop',color:'#ffb491',cost:620,near:['home','shop'],theme:'夜を楽しむ街',text:'商店を観覧車のある夜市に。駅や住宅に近いと繁盛。夜は観光客でにぎわいます。',rule:'隣の住宅・商店と中央駅',paths:['観光特区','市民の祭り'],styles:['夜間の観光収入が2倍、追加で6 MW消費','消費電力を抑え、幸福度＋3 × 段階']},
 {name:'天潮研究塔',type:'lab',color:'#a3c8ff',cost:850,near:['gen','lab'],theme:'潮と共に生きる街',text:'研究所を防潮拠点に。隣に発電所を誘致して、高潮から守る範囲を広げられます。',rule:'隣の潮力・研究所と高台',paths:['広域防潮','蓄電都市'],styles:['防潮範囲をさらに1区画拡張','常時＋8 MW × 段階']}
]
const ranks=[0,24,118,360],book=document.createElement('dialog')
book.id='book';document.body.append(book)
function bay(){
 return city.bay??={sites:visions.map(()=>({id:null,xp:0,path:0})),log:[],days:[],peak:0,quiet:false}
}
const seasons=['春','夏','秋','冬']
const seasonNotes=['花見で社の森1段階につき幸福度＋2（最大＋10）','夏祭り。夜市の収入は2倍、冷房で住宅1棟につき＋1 MW','収穫期。海田の生産量が1.5倍','暖房で住宅1棟につき＋2 MW。海田の生産量は75%']
function season(){return floor(city.time/72)%4}
function harvest(){return [100,100,150,75][season()]+(region===1?50:0)}
function validateBay(v){
 let b=v.bay;if(b===undefined)return
 if(!b||typeof b!=='object'||Array.isArray(b))throw Error()
 if(b.years!==undefined&&(!Array.isArray(b.years)||!b.years.every(s=>typeof s==='string')))throw Error()
 if(b.year!==undefined&&(!b.year||!['people','joy','hours','tour','safe'].every(k=>Number.isFinite(b.year[k]))))throw Error()
 if(!Array.isArray(b.sites)||b.sites.length!==3||!Array.isArray(b.log)||!Array.isArray(b.days)||!Number.isFinite(b.peak))throw Error()
 b.sites.forEach((s,i)=>{
 if((s.id!==null&&(typeof s.id!=='string'||v.tiles[s.id]?.type!==visions[i].type))||![0,1].includes(s.path)||!Number.isFinite(s.xp)||s.xp<0)throw Error()
 })
 if(!b.days.every(n=>Number.isFinite(n)&&n>=0)||!b.log.every(n=>typeof n==='string'))throw Error()
 b.log=b.log.slice(0,8);b.days=b.days.slice(-24)
}
function rank(site){return ranks.filter(n=>site.xp>=n).length}
function districtAt(id){return bay().sites.find(v=>v.id===id)}
function safeHeight(id){
 let tower=bay().sites[2]
 return height(id)+(tower.id&&dist(id,tower.id)<=reach(rank(tower),tower.path)?1.6:0)
}
function fit(i,id){
 let [a,b]=from(id),score=0
 for(let [u,v] of dirs){
 let other=city.tiles[key(a+u,b+v)]
 if(!other){if(!i)score++;continue}
 if(visions[i].near.includes(other.type))score+=2
 if(i===1&&other.type==='hub')score+=3
 if(i===2&&other.h>=2)score++
 }
 return min(6,1+floor(score/2))
}
function rate(i,site,s){
 if(!site.id||!live[site.id]?.connected)return 0
 let f=fit(i,site.id)
 return max(1,f-(s.energy<s.load?2:0)-(s.food<s.pop?1:0))
}
function applyDistricts(s){
 s.reserve=0;s.bonus=season()===0?min(10,2*s.parks):0;s.nightIncome=0
 bay().sites.forEach((site,i)=>{
 if(!site.id||!live[site.id]?.connected)return
 let tier=rank(site),alt=site.path===1
 if(i===0){
 s.food+=tier*(30+(tier>1&&!alt?80:0))
 if(tier>1&&alt)s.bonus+=tier*4
 }else if(i===1){
 s.load+=tier>1&&!alt?6:0
 if(tier>1&&alt)s.bonus+=tier*3
 if(city.time%24>=18||city.time%24<6){
 s.nightIncome=nightRevenue(s.pop,tier,site.path);s.rev+=s.nightIncome
 }
 }else if(tier>1&&alt){s.reserve=8*tier;s.energy+=s.reserve}
 })
}
function logBay(message){
 let b=bay();b.log.unshift('DAY '+(floor(city.time/24)+1)+'　'+message);b.log=b.log.slice(0,8)
}
function growBay(s){
 let b=bay(),changed=false
 b.peak=max(b.peak,s.pop)
 let year=b.year??={people:0,joy:0,tour:0,safe:0,hours:0}
 if(floor(city.time)%72===0){
 changed=true
 if(season()===0&&year.hours){
 let years=b.years??=[]
 years.unshift(floor(city.time/288)+'年目　最高 '+year.people+'人　平均幸福度 '+round(year.joy/year.hours)+'%　観光 ¥'+year.tour+'　浸水なし '+round(100*year.safe/year.hours)+'%')
 b.years=years.slice(0,12)
 year=b.year={people:0,joy:0,tour:0,safe:0,hours:0}
 }
 logBay(seasons[season()]+'の到来');toast(seasons[season()]+'　'+seasonNotes[season()])
 }
 year.people=max(year.people,s.pop);year.hours++;year.joy+=s.happy;year.tour+=s.nightIncome;if(!s.wet)year.safe++
 if(floor(city.time)%24===0){
 b.days.push(s.pop);b.days=b.days.slice(-24)
 }
 b.sites.forEach((site,i)=>{
 if(!site.id||rank(site)===4)return
 let old=rank(site);site.xp+=rate(i,site,s)
 if(rank(site)>old){
 changed=true
 let msg=visions[i].name+'が第'+rank(site)+'段階へ'+(old===1?'。新しい方針を選べます':'')
 logBay(msg);toast(msg);chime(786)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)festival=0
 }
 })
 if(changed)rebuild()

}
function bayHud(){
 let b=bay(),active=b.sites.filter(s=>s.id)
 $('#bay').textContent=active.length?'名所を育てる　'+active.length+'/3':'名所をつくる'
 if(typeof window.updateCoach!=='function')return
 if(b.quiet&&!mark){
 $('#coach').hidden=!diagnosis.alerts.some(a=>a.level==='danger')
 let top=active.sort((a,b)=>Number(rank(a)===4)-Number(rank(b)===4)||b.xp-a.xp)[0]
 document.querySelectorAll('.suggest').forEach(el=>el.classList.remove('suggest'))
 $('#chapter').textContent=(speed?'':'Ⅱ 停止中　')+(floor(city.time/288)+1)+'年目の'+seasons[season()]+'　最高 '+max(b.peak,stats.pop)+'人'
 $('#mission').textContent=top?visions[b.sites.indexOf(top)].name+'　'+['開業','成長','繁栄','円熟'][rank(top)-1]:'どんな街を残しますか？'
 $('#bar').value=top?min(1,top.xp/(ranks[rank(top)]||360)):0
 $('#status').textContent=top?(rank(top)===4?'最終段階':'発展 '+top.xp+' / '+ranks[rank(top)])+'　食料 '+stats.food+'人分':'海の庭園・夜市・防潮塔'
 $('#status').classList.remove('nearText')
 $('#bar').classList.remove('near')
 if(!speed&&$('#coach').hidden){$('#coach').hidden=false;$('#lead').textContent='時間が止まっています';$('#why').textContent='時間を進めると名所や街が育ちます。';$('#next').textContent='時間を進める';tip={k:'play'}}
 }
}
const artDefs=[
 '<path fill="#1e766a" d="M0 78L98 53 205 76 260 60V104H0Z"/>'+[0,1,2].map((j)=>'<circle cx="'+(88+j*43)+'" cy="'+(58-20*(j%2))+'" r="34" fill="#53c0a3" stroke="#aeffe5" stroke-width="3"/>').join('')+'<path fill="#d8fff5" d="M28 38Q62 16 79 28L121 15 92 39 68 49Z"/>',
 '<path stroke="#ffcb89" stroke-width="5" d="M92 100L130 51 168 100"/><circle cx="130" cy="51" r="46" fill="#322956" stroke="#ffe69b" stroke-width="3"/>'+Array.from({length:12},(_,j)=>'<g transform="rotate('+j*30+' 130 51)"><path d="M130 51V6" stroke="#ffb591"/><circle cx="130" cy="6" r="5" fill="#ff8272"/></g>').join(''),
 '<path fill="#173461" d="M89 103L122 17 130 0 139 17 171 103Z"/>'+[0,1,2,3].map(j=>'<ellipse cx="130" cy="'+(23+j*19)+'" rx="'+(31+j*8)+'" ry="8" fill="none" stroke="#acf5ff" stroke-width="3"/>').join('')
]
function nightRevenue(pop,tier,path){
 return round(min(pop,100*tier)*.24*(tier>1&&path===0?2:1)*(season()===1?2:1))
}
function reach(tier,path){return tier+(tier>1&&path===0?1:0)}
function benefit(i,tier,path,id){
 let alt=tier>1&&path===1
 if(i===0)return '食料 ＋'+tier*(tier>1&&!path?110:30)+'人分'+(alt?'・幸福度 ＋'+tier*4+'%':'')
 if(i===1)return '夜間 ＋¥'+nightRevenue(stats.pop,tier,path)+'/時'+(alt?'・幸福度 ＋'+tier*3+'%':tier>1?'・電力 6 MW 使用':'')
 let r=reach(tier,path)
 return '半径'+r+'区画を防潮'+(alt?'・発電 ＋'+tier*8+' MW':'')
}
function openBay(){
 let b=bay()
 book.innerHTML='<button class="exit">戻る</button><small>SHIOMI　/　都市計画</small><h2>名所を育てる</h2><p>欲しい効果を選び、おすすめの場所で開業しましょう。元の施設はそのまま働き、時間が進むと名所が育ちます。</p><div id="districts"></div>'
 book.querySelector('.exit').onclick=()=>book.close()
 b.sites.forEach((s,i)=>{
 let v=visions[i],tier=rank(s),type=kinds[v.type][0]
 let sites=Object.keys(city.tiles).filter(j=>city.tiles[j].type===v.type).sort((a,b)=>Number(live[b].connected)-Number(live[a].connected)||fit(i,b)-fit(i,a))
 let el=document.createElement('section')
 el.className='district';el.style.setProperty('--tint',v.color)
 let intent=['食料を増やす','夜に稼ぐ','浸水を防ぐ'][i]
 let rule=['周りに海を残し、社の森や海田を隣に建てる。','中央駅や住宅の隣を選ぶ。隣に商店を増やす。','隣に潮力や研究所を建てる。隣の島の地盤を2段以上にする。'][i]
 el.innerHTML='<svg preserveAspectRatio="none" viewBox="0 0 260 102" class="art" style="background:linear-gradient('+['#185a83,#82e3da','#232353,#d36572','#1f305e,#9882fa'][i]+')"><circle cx="210" cy="32" r="19" fill="#ffedbf"/>'+artDefs[i]+'<path fill="#173051" d="M0 92Q54 85 121 92 188 98 260 88V104H0Z"/></svg><div class="copy"><small>'+v.name+'　'+(s.id?'Lv.'+tier:'')+'</small><h3>'+intent+'</h3><div class="effect"></div><div class="context"></div><select aria-label="'+v.name+'の場所"></select><div class="growth"></div><button class="action"></button><div class="policy"></div><div class="extra"></div></div>'
 let select=el.querySelector('select'),action=el.querySelector('.action'),effect=el.querySelector('.effect'),context=el.querySelector('.context'),growth=el.querySelector('.growth'),policy=el.querySelector('.policy'),extra=el.querySelector('.extra')
 for(let id of sites){
 let note=id===s.id?'現在地':!live[id].connected?'停止中':id===sites[0]?'おすすめ':''
 select.add(new Option(type+' '+id+(note?'　'+note:''),id))
 }
 if(s.id)select.value=s.id
 select.hidden=!sites.length
 let cost=city.free?0:s.id?floor(v.cost/3):v.cost
 function labels(){
 let id=select.value,same=id===s.id,connected=live[id]?.connected
 let count=id?Object.keys(city.tiles).filter(j=>dist(j,id)<=reach(tier,s.path)).length:0
 effect.textContent=benefit(i,tier,s.path,id)
 context.textContent=!id?'まずは'+type+'を1つ建てます。':!connected?'中央駅につなぐと稼働します。':[
 '街全体に供給。季節が変わってもこの分は一定です。',
 stats.pop?'18時〜翌6時。今の人口と季節での見込みです。':'住民が増えると夜間の観光収入が入ります。',
 'この島を含む'+count+'島を高潮から守ります。'
 ][i]
 let gain=id?rate(i,{id},stats):0
 let hours=tier===4||!gain?0:Math.ceil((ranks[tier]-s.xp)/gain)
 growth.innerHTML=(tier===4?'<strong>最高レベルに到達</strong>':(hours?'<strong>Lv.'+(tier+1)+'まで約'+hours+'時間</strong>（街の時間）':'')+'<small>早く育てるには</small>'+rule)
 if(s.id&&tier<4)growth.innerHTML='<progress value="'+s.xp+'" max="'+ranks[tier]+'"></progress>'+growth.innerHTML
 action.textContent=!sites.length?type+'を建てる':same?'街で見る':!connected?'中央駅と接続してください':cost>city.coins?'資金不足　¥'+cost:(s.id?'ここに移転':s.xp?'再開する':'ここで開業')+'　¥'+cost
 action.disabled=!!sites.length&&!same&&(!connected||cost>city.coins)
 policy.hidden=!same
 }
 if(s.id){
 if(tier>=2){
 policy.innerHTML='<small>方針を選ぶ・変更無料</small>'
 v.paths.forEach((name,j)=>{
 let option=document.createElement('button')
 option.className='strategy';option.setAttribute('aria-pressed',String(j===s.path))
 option.innerHTML='<strong>'+(j===s.path?'✓ ':'')+name+'</strong><span>'+benefit(i,tier,j,s.id)+'</span>'
 option.onclick=()=>{
 if(j===s.path)return
 let scroll=book.scrollTop
 snapshot();s.path=j;logBay(v.name+'が「'+name+'」を採用');refresh();openBay();book.scrollTop=scroll
 }
 policy.append(option)
 })
 }else policy.innerHTML='<small>Lv.2 で '+v.paths.join(' / ')+' を選べます</small>'
 let pause=document.createElement('button');pause.textContent='休止する（成長は保存）'
 pause.onclick=()=>{snapshot();s.id=null;logBay(v.name+'が休止');refresh();openBay()};extra.append(pause)
 }
 select.onchange=labels;labels()
 action.onclick=()=>{
 book.close()
 if(!sites.length){suggest({k:v.type});return}
 let id=select.value
 if(id!==s.id){
 if(!pay(cost))return
 s.id=id;b.quiet=true;logBay(v.name+'が区画 '+id+' で開業')
 refresh();chime(610)
 }
 choose('pick');updateCoach();viewBefore??=currentView();hideResult()
 let [x,z]=pos(id)
 moveView({target:vec(x,innerWidth<760?10:6,z),pitch:.55,radius:innerWidth<760?46:40,yaw})
 if(!speed&&live[id].connected){started();setSpeed(1)}
 toast(v.name+'　'+(live[id].connected?benefit(i,tier,s.path,id):'中央駅への接続が必要です'))
 }
 $('#districts').append(el)
 })
 let weather=document.createElement('p')
 weather.innerHTML='<span class="tag">'+(floor(city.time/288)+1)+'年目・'+seasons[season()]+'</span>　'+seasonNotes[season()]+'<br><small>次の'+seasons[(season()+1)%4]+'まであと'+Math.ceil(72-city.time%72)+'時間。'+seasonNotes[(season()+1)%4]+'。</small>'
 $('#districts').after(weather)
 let log=document.createElement('div');log.className='log'
 log.innerHTML='<button style="float:right">'+(b.quiet?'目標ガイドを表示':'目標ガイドを隠す')+'</button><h3>潮見市の歩み</h3><small>最高人口 '+max(b.peak,stats.pop)+'人　／　開拓 '+(floor(city.time/24)+1)+'日目</small>'
 log.querySelector('button').onclick=()=>{b.quiet=!b.quiet;save();book.close();updateCoach()}
 if(b.days.length){
 let bars=document.createElement('div');bars.style.cssText='display:flex;height:46px;align-items:end;gap:5px;margin:12px 0'
 b.days.forEach((n,j)=>{let bar=document.createElement('span');bar.style.cssText='background:#80ead8;width:18px;height:'+max(3,100*n/max(1,b.peak))+'%';bar.title='人口 '+n+'人';bars.append(bar)})
 log.append(bars)
 }
 if(b.year){let p=document.createElement('p');p.textContent='今年の観光収入 ¥'+b.year.tour+'　平均幸福度 '+round(b.year.joy/max(1,b.year.hours))+'%';log.append(p)}
 for(let line of b.years||[]){let p=document.createElement('p');p.textContent=line;log.append(p)}
 for(let line of b.log){let p=document.createElement('p');p.textContent=line;log.append(p)}
 book.append(log)
 if(!book.open)book.showModal()
}
$('#bay').onclick=openBay

let districtMotion=[]
function resetDistrictArt(){districtMotion=[]}
function buildDistrict(id,x,y,z){
 const site=districtAt(id),i=bay().sites.indexOf(site),tier=rank(site)
 if(i===0){
 for(let j=0;j<8;j++){
 let a=j*PI/4
 tree(x+sin(a)*3.1,y,z+cos(a)*3.1,.72+tier*.12,j%2===0)
 }
 for(let j=0;j<tier;j++){
 let Y=y+1.1+j*2.35,r=3.1-j*.44
 cyl(x,Y,z,r,.64,0x128780)
 cyl(x,Y+.35,z,r+.05,.1,aqua,true)
 cyl(x,Y+1,z,.59,2,0x229892)
 for(let k=0;k<10;k++){
 let a=k*T/10;part('ball',x+r*.8*cos(a),Y+.64,z+r*.8*sin(a),.64,.63,.64,k%2?0x79c957:0x3d9572)
 }}
 tree(x,y+tier*2.35,z,1.7,true)
 for(let k=0;k<tier;k++){
 let ray=new A.Group()
 let body=new A.Mesh(geos.ball,mint);body.scale.set(.63,.22,1.34);ray.add(body)
 let wings=[-1,1].map(side=>{
 let pivot=new A.Group(),wing=new A.Mesh(geos.ball,mint)
 wing.position.x=side*.94;wing.scale.set(1.38,.09,.73);pivot.add(wing);ray.add(pivot);return pivot
 })
 movable(ray,ivory,0,0,-1.53,.078,.07,2.1)
 group.add(ray);districtMotion.push(t=>{
 ray.visible=live[id].connected
 let a=t*.24+k*2.2,r=7+k*2.1
 ray.position.set(x+r*sin(a),y+4+k*1.6+sin(t*.95+k)*2,z+r*cos(a))
 ray.rotation.y=a+PI/2;wings[0].rotation.z=sin(t*2+k)*.54;wings[1].rotation.z=-wings[0].rotation.z
 })
 }
 }else if(i===1){
 let R=3.8+tier*.99,H=y+R+2.45
 for(let j of [-1,1]){
 beam(vec(x+j*2.85,y,z),vec(x,H,z),.46,.46,red)
 for(let l=-1;l<=1;l++){
 box(x+l*2.28,y+1,z+2.26*j,1.94,2,1.62,ink)
 box(x+l*2.28,y+2.15,z+2.26*j,2.24,.32,2,l===0?red:0xf19957)
 box(x+l*2.28,y+1,z+3.09*j,1.47,.92,.12,gold,0,true)
 }}
 let wheel=new A.Group();wheel.position.set(x,H,z);group.add(wheel)
 let gondolas=[],N=tier*4+8
 for(let j=0;j<N;j++){
 let a=j*T/N,b=(j+.5)*T/N,r=R*cos(PI/N)
 movable(wheel,ivory,sin(a)*R*.5,cos(a)*R*.5,0,.083,R,.09).rotation.z=-a
 movable(wheel,j%2?lamp:mint,sin(b)*r,cos(b)*r,0,2*R*sin(PI/N)+.05,.15,.15).rotation.z=-b
 let cab=new A.Group();wheel.add(cab);cab.position.set(sin(a)*R,cos(a)*R,.39)
 movable(cab,j%2?rouge:ivory,0,-.36,0,.87,.86,.74)
 movable(cab,lamp,0,-.31,0,.9,.38,.78);gondolas.push(cab)
 }
 sign(x,y+2.85,z+3.43,'夜市','#c72754',1.02,2.38)
 districtMotion.push(t=>{
 let a=live[id].connected?t*.16:0
 wheel.rotation.z=a;for(let cab of gondolas)cab.rotation.z=-a
 })
 }else{
 let H=9+tier*3.2
 part('cone',x,y+H/2,z,2.66,H,2.66,0x275077)
 for(let j=0;j<6;j++){
 let a=j*T/6
 beam(vec(x+3.1*sin(a),y,z+3.1*cos(a)),vec(x,y+H+2,z),.31,.38,white)
 }
 for(let l=0;l<=tier;l++){
 let Y=y+3.6+l*3.4,r=3.4-l*.33
 cyl(x,Y,z,r,.68,blue);cyl(x,Y+.34,z,r+.1,.19,aqua,true)
 }
 let core=new A.Mesh(geos.ball,mint);core.scale.set(1.06,1.66,1.06);group.add(core)
 districtMotion.push(t=>{core.position.set(x,y+H+2.2+sin(t*2)*.49,z);core.rotation.y=t})
 for(let j=0;j<32;j++){
 let a=j*T/32,b=(j+1)*T/32,r=4.31
 beam(vec(x+r*sin(a),y+2.45,z+r*cos(a)),vec(x+r*sin(b),y+2.45,z+r*cos(b)),.15,.15,aqua,true)
 }
 sign(x,y+3,z+3,'天潮','#3069c0',1.2,2.8)
 }
}
function animateDistricts(){for(let animate of districtMotion)animate(flow)}
