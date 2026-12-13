'use strict'
const A=THREE,canvas=$('#world'),renderer=new A.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}),scene=new A.Scene(),camera=new A.PerspectiveCamera(42,1,.12,1000)
const vec=(...args)=>new A.Vector3(...args),C=x=>new A.Color(x)
function resize(){renderer.setPixelRatio(min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
onresize=resize;resize()
const hemi=new A.HemisphereLight(0xffeeee,0xc59cbd,1.65),sun=new A.DirectionalLight(0xffd0a0,2.15)
sun.position.set(-35,38,-20);scene.add(sun,hemi)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=A.PCFShadowMap
renderer.shadowMap.autoUpdate=false
sun.castShadow=true
sun.shadow.mapSize.setScalar(innerWidth<750?1024:2048)
Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:.5,far:150})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.035
sun.shadow.bias=-.00025
scene.add(sun.target)
scene.fog=new A.FogExp2(0xffbba0,.0048)
let target=vec(0,5,0),yaw=.095,pitch=.365,radius=innerWidth<750?92:72,ride=false,rideIndex=0,flow=0
function center(){window.resetFocus?.();target.set(0,5,0);yaw=.095;pitch=.365;radius=innerWidth<750?92:72}
const shared={wet:{value:0},bayMap:{value:null},bayView:{value:new A.Matrix4()},day:{value:1},clock:{value:0},dusk:{value:1},sunDir:{value:vec(.24,.13,-1).normalize()}}
let shader=`
uniform float day,clock,dusk,wet;
uniform vec3 sunDir;
varying vec3 wp;
float rnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);
}
vec3 sky(vec3 d){
 float y=max(0.,d.y);
 vec3 top=mix(vec3(.025,.048,.16),vec3(.19,.58,.93),day);
 vec3 edge=mix(vec3(.19,.18,.38),vec3(.84,.93,1.),day);
 edge=mix(edge,vec3(1.,.58,.39),dusk);
 top=mix(top,vec3(.32,.32,.69),dusk);
 vec3 col=mix(edge,top,smoothstep(0.,.57,y));
 float r=length(d-sunDir);
 col+=vec3(1.,.64,.29)*(exp(-r*6.)*.74+1.-smoothstep(.051,.054,r))*(day+dusk);
 vec2 uv=d.xz/(y+.02);
 float cloud=noise(uv*vec2(1.,4.)+clock*.004)*.6+noise(uv*vec2(3.,12.))*.28+noise(uv*14.)*.12;
 col+=smoothstep(.51,.82,cloud)*smoothstep(.0,.15,y)*(.12+day*.25)*vec3(1.,.83,.81);
 col+=step(.998,rnd(floor(uv*95.)))*(1.-day)*(1.-dusk)*smoothstep(.02,.3,y);
 vec3 overcast=mix(vec3(.14,.20,.34),vec3(.57,.69,.78),day)*(.62+.5*cloud);
 return mix(col,overcast,wet*.86);
}`
function material(src){return new A.ShaderMaterial({uniforms:shared,side:A.DoubleSide,vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',fragmentShader:shader+src})}
let sky=new A.Mesh(new A.SphereGeometry(650,32,24),material('void main(){gl_FragColor=vec4(sky(normalize(wp-cameraPosition)),1.);}'))
let ocean=new A.Mesh(new A.PlaneGeometry(1400,1400),material(`
uniform mat4 bayView;
uniform sampler2D bayMap;
void main(){
 vec3 dir=normalize(wp-cameraPosition);
 vec2 p=wp.xz;
 float wave=noise(p*vec2(.44,2.)+clock*.36)+.5*noise(p*vec2(2.,6.)-clock*.53);
 vec3 refl=reflect(dir,normalize(vec3(.035*sin(wave*6.),1.,(wave-.76)*.16)));
 vec3 deep=mix(vec3(.018,.095,.2),vec3(.035,.49,.65),day);
 deep=mix(deep,vec3(.104,.28,.47),dusk*.67);
 vec3 color=mix(deep,sky(refl),.09+.82*pow(1.-abs(dir.y),3.));
 color+=vec3(.24,.78,.91)*smoothstep(1.17,1.48,wave)*.27;
 color+=vec3(1.,.53,.2)*exp(-abs(refl.x-sunDir.x)*22.)*max(0.,-refl.z)*dusk*max(0.,wave-.69);
 float tideLight=sin(length(p)*.51+clock*.72+noise(p*.17)*3.);
 float plankton=smoothstep(.62,1.,tideLight)*smoothstep(.75,1.16,wave);
 color+=vec3(.04,.62,.55)*plankton*(1.-day)*exp(-length(p)*.018);
 vec4 proj=bayView*vec4(wp,1.);
 vec2 uv=proj.xy/proj.w*.5+.5;
 uv+=vec2(wave-.74,noise(p*vec2(1.,5.)+clock*.75)-.5)*vec2(.011,.032)*(1.+wet);
 vec4 reflected=texture2D(bayMap,uv);
 float fade=smoothstep(.0,.04,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 color=mix(color,reflected.rgb*vec3(.81,.92,1.)+.065*color,fade*reflected.a*(.64-.2*day));
 if(wet>.01){
  vec2 q=p*1.37;
  float seed=rnd(floor(q)),life=fract(clock*1.9+seed*10.);
  float ring=abs(length(fract(q)-.5)-.44*life);
  color+=wet*vec3(.28,.54,.64)*(1.-smoothstep(.0,.045,ring))*(1.-life)*step(.55,seed)*(1.-smoothstep(24.,91.,length(wp-cameraPosition)));
 }
 gl_FragColor=vec4(color,1.);
}`))
ocean.rotation.x=-PI/2;scene.add(sky,ocean)
const geos={box:new A.BoxGeometry(),round:new A.CylinderGeometry(1,1,1,24),hex:new A.CylinderGeometry(1,1,1,6),ball:new A.IcosahedronGeometry(1,0),cone:new A.CylinderGeometry(.25,1,1,8),roof:new A.CylinderGeometry(.48,1,1,4)}
const kit=prepareKit(A,geos),halos=harborLighting(A)
const lit=new A.MeshLambertMaterial(),neon=new A.MeshBasicMaterial(),dummy=new A.Object3D()
let koiPoint=null,owner=null,batches={},group=new A.Group(),signs={},trains=[],fans=[],boats=[],people=[],puffs=[],picked=[]
scene.add(group)
function part(shape,x,y,z,w,h,d,color,rot=0,bright=false,tilt=0,roll=0){
 let k=shape+(bright?'!':'')
 dummy.position.set(x,y,z);dummy.rotation.set(tilt,rot,roll,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix()
 ;(batches[k]??=[]).push([dummy.matrix.clone(),C(color),owner,spinPart])
}
const box=(...p)=>part('box',...p),cyl=(x,y,z,r,h,color,bright=false)=>part('round',x,y,z,r,h,r,color,0,bright)
function flush(){
 for(let [k,list] of Object.entries(batches)){
 let mesh=new A.InstancedMesh(geos[k.replace('!','')],kit.materials[k]||(k.endsWith('!')?neon:lit),list.length)
 mesh.castShadow=mesh.receiveShadow=!mesh.material.isMeshBasicMaterial
 list.forEach(([mat,col,,motion],i)=>{
  mesh.setMatrixAt(i,mat);mesh.setColorAt(i,col)
  if(motion)spinning.push({mesh,i,mat,motion})
 })
 mesh.userData.ids=list.map(v=>v[2]);group.add(mesh)
 }
 batches={}
}
const ink=0x233553,white=0xe2ded6,blue=0x4f7898,aqua=0x67ffe1,pink=0xff679b,gold=0xffcf70,red=0xdc4233
function sign(x,y,z,txt,color,w=.8,h=3,rot=0){
 halos.add(x,y,z+.15,2.7,color)
 let key=txt+color
 if(!signs[key]){
 let a=document.createElement('canvas');a.width=128;a.height=384;let g=a.getContext('2d')
 g.fillStyle=color;g.fillRect(0,0,128,384);g.fillStyle='#fffbe4';g.strokeStyle='#fffbe4';g.lineWidth=5;g.strokeRect(7,7,114,370);g.font='bold 93px sans-serif';g.textAlign='center';g.textBaseline='middle'
 Array.from(txt).forEach((v,i)=>g.fillText(v,64,192+(i-(txt.length-1)/2)*104))
 let map=new A.CanvasTexture(a);map.colorSpace=A.SRGBColorSpace
 signs[key]=new A.MeshBasicMaterial({map,side:A.DoubleSide})
 }
 let m=new A.Mesh(geos.box,signs[key]);m.scale.set(w,h,.09);m.position.set(x,y,z);m.rotation.y=rot;group.add(m)
}
function tree(x,y,z,s=1,sakura=false){
 cyl(x,y+.8*s,z,.13*s,s*1.6,0x503738)
 for(let i=0;i<4;i++){
 let r=(.7+.28*hash(x+i,z))*s
 part('ball',x+cos(i*2)*s*.52,y+(1.6+i*.23)*s,z+sin(i*2)*s*.52,r,r*.85,r,sakura?[[0xd76698,0xfa88b0,0xffadca,0xffd2d8],[0x176559,0x338454,0x71a151,0x93b953],[0xb93e27,0xed652f,0xfaa533,0xffc950],[0x7294b4,0x9dbbdf,0xcde9ff,0xf7ffff]][season()][i]:[0x176559,0x338454,0x71a151,0x93b953][i])
 }}
function build(id){
 let v=city.tiles[id],[x,z]=pos(id),y=height(id),k=v.type,n=v.n,r=hash(x,z)
 part('hex',x,(y-2)/2,z,5.49,y+2,5.49,0x253551)
 part('hex',x,y-.48,z,5.53,.14,5.53,live[id].connected?(v.color||aqua):0xff634f,0,true)
 part('hex',x,y-.14,z,5.55,.28,5.55,0xa8bbc7)
 part('hex',x,y+.055,z,5.04,.07,5.04,k==='park'||k==='land'?0x67a579:0x526682)
 for(let i=0;i<6;i++){
 let a=i*PI/3
 box(x+cos(a)*4.39,y+.101,z+sin(a)*4.39,.07,.03,3.3,0xf6e2b9,-a)
 }
 if(districtAt(id)){buildDistrict(id,x,y,z);return}
 if((v.form||k==='gen')&&v.form!=='wind'){buildForm(v,x,y,z);return}
 if(k==='hub'&&region){portStation(x,y,z);return}
 if(k==='hub'){
 halos.add(x,y+20,z,2.4,pink);halos.add(x,y+12.9,z+2.5,5,gold)
 cyl(x,y+.58,z,3.85,1.14,white)
 cyl(x,y+1.16,z,3.9,.29,ink)
 cyl(x,y+1.37,z,3.38,.18,aqua,true)
 cyl(x,y+2.88,z,2.15,2.9,blue)
 for(let i=0;i<18;i++){let a=i*T/18;cyl(x+2.12*sin(a),y+2.85,z+2.12*cos(a),.11,2.9,white)}
 kit.place('beacon',x,y+4,z)
 for(let i=0;i<9;i++)cyl(x,y+14+i*.67,z,.49-i*.047,.67,i%2?white:red)
 cyl(x,y+20,z,.13,.32,pink,true);sign(x,y+3.28,z+2.44,'潮見駅','#137974',1,2.85)
 }else if(k==='home'){
 const style=floor(hash(x+9,z-12)*3),accent=v.color||[0xebd9bb,0xb1e2d8,0xffab85][style]
 let floors=5+floor(r*3)+2*(n-1),annex=n+2+style
 for(let j=0;j<floors;j++){
 let w=style===1?1-.18*j/(floors-1):j>=floors-2?.82:1
 kit.place('terrace',x-.94,y+j*1.1,z-.91,w,1,w,style===2&&j%2?.15:0,accent)
 }
 halos.add(x-.94,y+floors*.62,z+.85,3.2,gold)
 kit.place('penthouse',x-.94,y+floors*1.1,z-.91,.82,1,.82)
 if(style===1)tree(x-.16,y+floors*1.1+.25,z-.92,.88,true)
 for(let j=0;j<annex;j++)kit.place('terrace',x+1.39,y+j*1.1,z+1.41,.62,1,.68,PI/2,accent)
 kit.place('penthouse',x+1.39,y+annex*1.1,z+1.41,.62,1,.68,PI/2)
 tree(x-2,y,z+2,.86,true);tree(x+2.27,y,z-1.74,.82)
 }else if(k==='lab'){
 let floors=4+2*n+floor(r*2)
 for(let j=0;j<floors;j++)kit.place('labFloor',x,y+j*1.55,z,1,1,1,j*(r-.5)*.6,v.color)
 kit.place('observatory',x,y+floors*1.55,z)
 halos.add(x,y+floors*1.55+.6,z+2.5,3.6,aqua)
 for(let i=0;i<3;i++){
 let a=i*T/3+.56
 let X=x+cos(a)*2.56,Z=z+sin(a)*2.56
 cyl(X,y+2.5,Z,.42,5,white);cyl(X,y+5,Z,.43,.26,aqua,true)
 }
 sign(x,y+4,z+2.55,'海洋研','#1774af',1,3.15)
 }else if(k==='shop'){
 for(let i=0;i<4;i++){
 let X=x+(i%2?1.51:-1.51),Z=z+(i<2?-1.56:1.56)
 let tall=(i<2?1.3+.23*(n-1):.89+.12*(n-1))+.36*(hash(X,Z)-.5)
 let shop=(i+floor(8*r))%8
 halos.add(X,y+1.14,Z+1.66,2.4,0xff7538)
 kit.place('merchant',X,y,Z,.92,tall,.94,0,v.color||[0x983658,0xd64633,0x097d8d,0x991c32,0x207a72,0xbf6235,0x714492,0x3672ae][shop])
 sign(X+.76,y+2.29*tall,Z+1.57,['寿司','甘味','潮の湯','居酒屋','茶房','焼鳥','夜市','鮮魚'][shop],['#21628b','#c43279','#186fa1','#dc4131','#0d7650','#cc501f','#763fbe','#1969a0'][shop],.69,1.87*tall)
 }
 sign(x,y+3.82,z+.13,['潮横丁','灯小路','波市場'][floor(r*3)],'#c51a48',1.08,3.3)
 }else if(k==='park'){
 for(let i=0;i<7+n;i++){let a=i*.64+2;tree(x+cos(a)*3.48,y,z+sin(a)*3.48,.75+.41*hash(i,x),true)}
 box(x,y+.1,z+2,1.55,.1,4.5,0xe0baa3)
 halos.add(x,y+1.4,z+.63,3.1,gold)
 for(let i=0;i<n+1;i++)kit.place('pagoda',x,y+i*1.59,z-.84,1-i*.11,1,1-i*.11,0,v.color)
 cyl(x,y+2.46+n*1.59,z-.84,.075,1.6,0xf4bb59)
 for(let j=0;j<5;j++)cyl(x,y+2.15+n*1.59+j*.16,z-.84,.29-j*.04,.063,0xf4bb59)
 for(let j of [-1,1])cyl(x+j*1.07,y+1.5,z+3,.15,3,red)
 box(x,y+2.5,z+3,3.2,.17,.24,red);box(x,y+3,z+3,3.8,.24,.34,ink)
 }else if(k==='farm'){
 for(let j=-1;j<=1;j++)kit.place('greenhouse',x+j*2.01,y,z,1,1+.25*(n-1),j===0?1.25:1)
 }else if(k==='gen'){
 for(let i=0;i<n+1;i++){
 let X=x+(i%2?1.86:-1.86),Z=z+(i<2?-1.4:1.4),H=7.3+(i%2)*2
 cyl(X,y+.6,Z,1.38,1.2,blue);cyl(X,y+1.22,Z,1.35,.15,v.color||aqua,true)
 part('cone',X,y+H*.5,Z,.36,H,.36,white)
 let rotor=new A.Group();rotor.position.set(X,y+H,Z+.28)
 for(let j=0;j<3;j++)kit.attach(rotor,'blade',-j*T/3)
 let cap=new A.Mesh(geos.ball,mint);cap.scale.set(.31,.31,.42);rotor.add(cap)
 group.add(rotor);fans.push(rotor)
 }
 }else{tree(x,y,z,1.15)}
}

const ivory=new A.MeshLambertMaterial({color:white}),dark=new A.MeshLambertMaterial({color:ink}),lamp=new A.MeshBasicMaterial({color:gold}),mint=new A.MeshBasicMaterial({color:aqua}),rouge=new A.MeshBasicMaterial({color:red})
function movable(parent,m,x,y,z,w,h,d){
 let mesh=new A.Mesh(geos.box,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh
}
function beam(a,b,width,h,color,light=false){
 let p=a.clone().lerp(b,.5),v=b.clone().sub(a)
 box(p.x,p.y,p.z,width,h,v.length()+.04,color,Math.atan2(v.x,v.z),light,-Math.atan2(v.y,hypot(v.x,v.z)))
}
function port(id,a){let [x,z]=pos(id);return vec(x+4.68*cos(a),height(id)+1.69,z+4.68*sin(a))}
function rail(a,b){
 beam(a,b,.89,.31,ink)
 beam(a.clone().add(vec(0,.17,0)),b.clone().add(vec(0,.17,0)),.59,.06,0xc5dee4)
}
function makeTrain(points,i,a,b,kind='local',span=0){
 let root=new A.Group()
 kit.attach(root,'express',0,kind==='coast'?0x69f4ff:kind==='link'?0xffac91:i%2?mint.color:lamp.color)
 // Sample by distance, independently of the number of segments per bridge.
 let lengths=[0]
 for(let j=1;j<points.length;j++)lengths.push(lengths[j-1]+points[j].distanceTo(points[j-1]))
 let length=lengths.at(-1)
 function sample(d){
 d=(d%length+length)%length
 let j=1
 while(j<lengths.length-1&&lengths[j]<d)j++
 return points[j-1].clone().lerp(points[j],(d-lengths[j-1])/(lengths[j]-lengths[j-1]))
 }
 let id=kind==='coast'?'coast':edgeKey(a,b)
 root.userData.train=id
 group.add(root);trains.push({root,sample,i,length,distance:kind==='coast'?span*.4:i*3.4,a,b,id,kind,span,start:kind==='link'?lengths[24]:0})
}
function tracks(){
 const local=planFleet()
 coastLine()
 const stops=new Set()
 for(const [a,b] of edges)if(local.has(edgeKey(a,b))||dist(a,b)>1){stops.add(a);stops.add(b)}
 for(let id of stops){
 for(let i=0;i<24;i++){
 let a=i*T/24,p=port(id,a);rail(p,port(id,a+T/24))
 if(i%4===0)cyl(p.x,p.y-.84,p.z,.17,1.67,ink)
 if(i%4===2)cyl(p.x,p.y+.25,p.z,.1,.13,gold,true)
 }}
 edges.forEach(([a,b],i)=>{
 let [x,z]=pos(a),[X,Z]=pos(b),theta=Math.atan2(Z-z,X-x),p=port(a,theta),q=port(b,theta+PI)
 let pts=[p],long=dist(a,b)>1
 if(!long&&!local.has(edgeKey(a,b))){
  const start=vec(x,height(a)+.1,z),end=vec(X,height(b)+.1,Z)
  beam(start.clone().lerp(end,.39),start.clone().lerp(end,.61),1.2,.14,0xa7bfd0)
  return
 }
 if(long){
 owner='@'+edgeKey(a,b)
 let across=Object.keys(city.tiles).some(id=>{
 if(id===a||id===b)return false
 let [u,v]=pos(id),f=clamp(((u-x)*(X-x)+(v-z)*(Z-z))/((X-x)**2+(Z-z)**2),0,1)
 return hypot(u-x-f*(X-x),v-z-f*(Z-z))<5.5
 })
 let rise=across?min(22,p.distanceTo(q)*.49):min(3.2,p.distanceTo(q)*.095)
 for(let j=1;j<16;j++){
 let f=j/16,m=p.clone().lerp(q,f);m.y+=sin(f*PI)*rise
 pts.push(m)
 if(j%4===0)cyl(m.x,m.y/2,m.z,.27,m.y,ink)
 }}
 pts.push(q)
 for(let j=1;j<pts.length;j++)rail(pts[j-1],pts[j])

 owner=null
 if(!local.has(edgeKey(a,b))&&edgeKey(a,b)!==watchedLink)return
 let route=[]
 for(let j=0;j<=24;j++)route.push(port(a,theta+j*T/24))
 route.push(...pts.slice(1))
 for(let j=1;j<=24;j++)route.push(port(b,theta+PI-j*T/24))
 route.push(...pts.slice(0,-1).reverse())
 makeTrain(route,i,a,b,long?'link':'local',p.distanceTo(q))
 })
}
function landscape(){
 const edge=Math.max(0,...Object.keys(city.tiles).map(id=>hypot(...pos(id))))
 const coastRadius=max(151,edge+44)
 if(region===1)isletHills(coastRadius)
 for(let i=0;i<(region===1?0:180);i++){
 let a=i*2.4,r=coastRadius+hash(i)*66,x=sin(a)*r,z=cos(a)*r
 if(abs(x+86)<40&&z<0)continue
 let h=4+hash(i,9)**3*21
 box(x,h/2,z,4+hash(i)*4,h,7,region===2?0x383f87:0x687fa3)
 if(i%2===0)for(let j=1;j<h;j+=3)box(x,j,z,6,.27,7.04,region===2?0x68dcff:0xffdb96,0,true)
 if(i%3===0)cyl(x,h+1,z,.14,3,0xff7777,true)
 }
 for(let i=0;i<43;i++){
 let a=i*2.4
 part('cone',sin(a)*(coastRadius+94),1,cos(a)*(coastRadius+94),42,10+hash(i)*18,40,0x546497,a)
 }
 part('cone',-89,11,-coastRadius-42,67,35,65,0x555e88)
 part('cone',-89,28,-coastRadius-42,25,10,25,0xfce9eb)
 for(let i=0;i<5;i++){
 let boat=new A.Group()
 kit.attach(boat,'ferry')
 for(let j=0;j<2;j++){let m=movable(boat,mint,j?1:-1,.06,-3.5,.1,.03,4);m.rotation.y=j?-.16:.16}
 group.add(boat);boats.push(boat)
 }
}
function rebuild(){
 renderer.shadowMap.needsUpdate=true
 let previous=new Map(trains.map(t=>[t.id,t.distance/t.length])),riding=trains[rideIndex]?.id
 group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});group.clear();koiPoint=null;fans=[];boats=[];trains=[];people=[]
 spinning=[];halos.reset();resetDistrictArt();landscape();for(let id in city.tiles){owner=id;build(id)}owner=null;tracks();pairLights();flush();halos.finish(group)
 for(let tr of trains)if(previous.has(tr.id))tr.distance=previous.get(tr.id)*tr.length
 if(ride){rideIndex=trains.findIndex(t=>t.id===riding);if(rideIndex<0){rideIndex=0;tour()}}
 for(let i=0;i<min(100,Object.keys(city.tiles).length*4);i++){
 let person=new A.Group()
 movable(person,[lamp,rouge,ivory,mint][i%4],0,.29,0,.21,.42,.22);movable(person,ivory,0,.6,0,.21,.22,.21)
 group.add(person);people.push(person)
 }
}
function animateCity(dt){
 animateDistricts(dt);spinBuildings()
 let hour=city.time%24,day=clamp(.48+.85*sin((hour-6)*PI/12),0,1),dusk=max(0,1-abs(day-.5)*2)
 halos.darkness.value=.09+.55*(1-day)
 shared.day.value=day;shared.dusk.value=dusk;shared.clock.value+=dt
 shared.sunDir.value.set(-.14,max(.064,day*.46-.205),-1).normalize()
 scene.fog.color.copy(C(0x423c76)).lerp(C(0xa9d9f6),day).lerp(C(0xffac93),dusk)
 hemi.intensity=.66+day*1.44;sun.intensity=.26+day*2.1
 ocean.position.y=tide();sky.position.copy(camera.position)
 fans.forEach((f,i)=>f.rotation.z=flow*1.2+i)
 boats.forEach((b,i)=>{let a=i*2.4+flow*.043,r=31+7*i
 if(koiPoint){
  const d=hypot(koiPoint.x,koiPoint.z)
  if(abs(d-r)<6)r=d+6+2*(i%2)
 }
 b.position.set(cos(a)*r,tide(),sin(a)*r);b.rotation.y=-a})
 for(let tr of trains){
 let {root,sample}=tr
 root.visible=tr.kind==='coast'||!!(live[tr.a]?.connected&&live[tr.b]?.connected)
 tr.distance=(tr.distance+trainStep)%tr.length
 let d=tr.distance
 root.position.copy(sample(d))
 root.lookAt(root.position.clone().add(sample(d+.75).sub(sample(d-.75))))
 }
 people.forEach((m,i)=>{
 let route=routes[i%routes.length];m.visible=!!route
 if(!route)return
 let path=route.path,src=path[0],dest=path[path.length-1],out=(i%2===0),id=out?src:dest
 let a=i*4.2+flow*(out?.23:-.27),[x,z]=pos(id)
 m.position.set(x+4.16*cos(a),height(id)+.11+.045*abs(sin(flow*9+i)),z+4.16*sin(a))
 })
}
let flying=false,flight={},pad=null;let ray=new A.Raycaster(),ground=new A.Plane(vec(0,1,0),-2.5),cursor=null,hover=null,points=new Map(),drag=false,lastX=0,lastY=0,rotate=false
let ring=new A.Mesh(new A.RingGeometry(5.25,5.64,6,1,PI/6),new A.MeshBasicMaterial({color:aqua,side:A.DoubleSide,depthTest:false,transparent:true,opacity:.86}))
ring.renderOrder=99;scene.add(ring)
function project(x,y,H){
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
 ground.constant=-H;let v=ray.ray.intersectPlane(ground,vec())
 if(!v)return null
 let b=v.z/8.66,a=v.x/10-b/2,ra=round(a),rb=round(b),rc=round(-a-b)
 if(abs(ra-a)>abs(rb-b)&&abs(ra-a)>abs(rc+a+b))ra=-rb-rc
 else if(abs(rb-b)>abs(rc+a+b))rb=-ra-rc
 return key(ra,rb)
}
function hit(x,y,click=false){
 if(click||tool==='pick'||tool==='remove'||tool==='link'){
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
 if(click||Object.keys(city.tiles).length<55){
 let hits=ray.intersectObjects(group.children.filter(o=>o.isInstancedMesh),false)
 for(let h of hits){let id=h.object.userData.ids[h.instanceId];if(id&&!id.startsWith('@'))return id}
 }
 }
 for(let h=3;h>=0;h--){let i=project(x,y,1.3+h*1.15);if(i&&city.tiles[i]?.h===h)return i}
 return project(x,y,tide())
}
function pan(dx,dy){
 let k=radius*.77/innerHeight
 target.x=clamp(target.x-k*(dx*cos(yaw)+dy*sin(yaw)/sin(pitch)),-235,235)
 target.z=clamp(target.z+k*(dx*sin(yaw)-dy*cos(yaw)/sin(pitch)),-210,210)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 window.stopMove?.();canvas.setPointerCapture(e.pointerId);if(flying){pad=[e.clientX,e.clientY];return}points.set(e.pointerId,[e.clientX,e.clientY]);lastX=e.clientX;lastY=e.clientY;rotate=e.button===2||e.shiftKey;drag=points.size>1
}
canvas.onpointermove=e=>{
 if(flying){if(pad)pad=[e.clientX,e.clientY];return}let x=e.clientX,y=e.clientY;cursor=[x,y]
 if(!points.has(e.pointerId))return
 if(ride){railDrag(e);return}
 if(points.size===2){
 let old=points.get(e.pointerId),[ox,oy]=[...points].find(([i])=>i!==e.pointerId)[1]
 radius=clamp(radius*hypot(old[0]-ox,old[1]-oy)/max(1,hypot(x-ox,y-oy)),12,390)
 yaw+=Math.atan2(y-oy,x-ox)-Math.atan2(old[1]-oy,old[0]-ox)
 }else{
 let dx=x-lastX,dy=y-lastY
 if(!drag&&hypot(dx,dy)<4)return
 drag=true
 if(rotate){yaw-=dx*.007;pitch=clamp(pitch+dy*.006,.14,1.48)}
 else pan(dx,dy)
 }
 points.set(e.pointerId,[x,y]);lastX=x;lastY=y
}
canvas.onpointerup=e=>{
 if(flying){pad=null;return}points.delete(e.pointerId)
 if(!drag&&!rotate&&!ride){if(tool==='pick'&&pickTrain(e.clientX,e.clientY))return;let id=hit(e.clientX,e.clientY,true);if(id)act(id)}
 if(points.size){[lastX,lastY]=[...points.values()][0]}
}
canvas.onpointercancel=()=>{points.clear();pad=null}
canvas.onpointerleave=()=>cursor=null
canvas.onwheel=e=>{window.stopMove?.();e.preventDefault();if(ride){railZoom(e.deltaY*.001);return}radius=clamp(radius*Math.exp(e.deltaY*.001),12,390)}
let trainStep=0
$('#resume').onclick=()=>fly()
function nav(name,d,fn){
 let b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.innerHTML=svg(d);b.onclick=fn;$('nav').append(b)
}
nav('街の設定・保存・遊び方','M4 6h16M4 12h16M4 18h16',()=>{modeButton();$('dialog').showModal()})
nav('配送機を操縦する','M12 2l9 18-9-4-9 4zM12 4v12',fly)
nav('列車に乗る','M5 16V6Q5 3 12 3T19 6V16Q19 18 17 18H7Q5 18 5 16M5 11h14M8 14h1M15 14h1M9 18l-3 3M15 18l3 3',()=>openRail())
nav('中央駅へ','M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 1v6m0 10v6M1 12h6m10 0h6',center)
nav('街を回転','M4 12a8 8 0 1 0 3-6M3 3v6h6',()=>{window.stopMove?.();yaw+=PI/3})
nav('取り消す','M9 4L3 10l6 6M3 10h10q8 0 8 9',undo)
nav('効果音','M3 10v4M8 6v12M13 3v18M18 7v10M22 10v4',e=>{ctx??=new AudioContext();ctx.resume();muted=!muted;e.currentTarget.classList.toggle('on',!muted);chime(530)})
const keys=new Set()
onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 let k=e.key.toLowerCase();if(flying){if(k==='escape')fly();else keys.add(k);return}
 if(ride){railKey(e,k);return}
 if(k==='u'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing){
  if(e.repeat||points.size||e.target.matches?.('input,textarea,select,[contenteditable]'))return
  const id=cursor?hit(...cursor,true):selected||window.quickTarget?.()
  upgrade(id);return
 }
 if(k==='m'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){openPorts();return}
 if(k==='b'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){showCatalog();return}
 if(k==='escape')choose('pick')
 keys.add(k)
 if(!e.repeat){
 if(k==='z')undo()
 if(k===' '){e.preventDefault();setSpeed(speed?0:1)}
 if(k==='r')openRail();if(k==='f')fly()
 if(+k>0&&+k<10)selectTool(Object.keys(kinds)[+k-1])
 }}
onkeyup=e=>keys.delete(e.key.toLowerCase())
onblur=()=>keys.clear()
let lastHover=0,prev=performance.now(),uiTick=0
const updateWeather=harborWeather()
function frame(now){
 let dt=clamp((now-prev)/1000,0,.08);prev=now
 let elapsed=document.querySelector('dialog[open]')?0:dt*(ride?min(1,speed):speed)
 trainStep=ride?(document.querySelector('dialog[open]')?0:dt*(slow?1.6:2.9)):elapsed*5.1
 flow+=elapsed;let before=floor(city.time);city.time+=elapsed/10;uiTick+=elapsed
 if(floor(city.time)!==before){simulate(true);save()}
 else if(uiTick>.5){simulate();uiTick=0}
 animateCity(dt)
 if(flying)pilot(dt);else if(ride){
 if(!trains[rideIndex]?.root.visible){tour();toast('運休のため街に戻りました')}
 else followRail(trains[rideIndex],dt)
 }else{
 if(keys.size)window.stopMove?.();window.advanceView?.(dt)
 yaw+=dt*((keys.has('e')?1:0)-(keys.has('q')?1:0))
 pan(dt*400*(keys.has('a')-keys.has('d')),dt*400*(keys.has('w')-keys.has('s')))
 camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(radius).add(target);camera.lookAt(target)
 }
 camera.updateMatrixWorld();window.drawCoach?.()
 if(ride||flying||!cursor)hover=null
 else if(now-lastHover>90){hover=hit(...cursor);lastHover=now}
 let id=first||selected||window.guidedId?.()||hover
 ring.visible=!!id&&!ride&&!flying&&dist(id,'0,0')<=22&&(!!city.tiles[id]||tool!=='pick')
 if(ring.visible){let [x,z]=pos(id);ring.rotation.x=-PI/2;ring.position.set(x,city.tiles[id]?height(id)+.12:tide()+.1,z);ring.material.color.set(tool==='remove'?0xff6455:aqua)}
 showFestival(dt);trafficLayer();grid.visible=!!hover&&tool!=='pick'&&tool!=='remove'&&!ride&&!flying
 if(grid.visible){let [x,z]=pos(hover);grid.position.set(x,tide()+.06,z)}
 let focus=ride||flying?camera.position:target
 if(hypot(focus.x-sun.target.position.x,focus.z-sun.target.position.z)>18){
 sun.target.position.set(focus.x,0,focus.z);sun.position.copy(sun.target.position).add(vec(-35,38,-20));renderer.shadowMap.needsUpdate=true
 }
 updateWeather(dt,now)
 renderer.render(scene,camera);requestAnimationFrame(frame)
}




const plane=new A.Group(),beacon=new A.Group()
scene.add(plane,beacon);plane.visible=beacon.visible=false
movable(plane,ivory,0,0,0,1,.68,2.45)
movable(plane,dark,0,.33,-.39,.84,.48,1.18)
movable(plane,rouge,0,.12,.4,4.1,.18,.81)
movable(plane,mint,0,.04,1.24,.81,.31,.08)
for(let side of [-1,1]){
 movable(plane,ivory,side*1.84,.13,.3,.44,.51,1.62)
 movable(plane,mint,side*1.84,.13,1.19,.36,.36,.18)
 movable(plane,rouge,side*.36,.41,.95,.12,.8,.54)
}
let column=new A.Mesh(new A.CylinderGeometry(2.6,2.6,48,24),new A.MeshBasicMaterial({color:aqua,transparent:true,opacity:.3,depthWrite:false}))
column.position.y=24;beacon.add(column)
for(let i=0;i<4;i++){
 let o=new A.Mesh(new A.TorusGeometry(3.2,.088,6,36),mint);o.rotation.x=PI/2;o.position.y=7*i+4;beacon.add(o)
}
function delivery(prev){
 let ids=Object.keys(city.tiles).filter(i=>i!==prev&&city.tiles[i].type!=='land')
 flight.dest=ids[floor(Math.random()*ids.length)]
 let [x,z]=pos(flight.dest);beacon.position.set(x,0,z)
}
function fly(){
 window.clearPin?.()
 if(!flying&&Object.values(city.tiles).filter(v=>v.type!=='land').length<2)return toast('配送には建物が2つ以上必要です')
 flying=!flying;$('#ui').hidden=flying;$('#flight').hidden=$('#resume').hidden=!flying
 plane.visible=beacon.visible=flying;pad=null;keys.clear()
 if(flying){
 plane.position.set(0,23,26);flight={angle:0,v:0,count:0};delivery('0,0');if(!speed)setSpeed(1)
 }else{target.set(plane.position.x,5,plane.position.z);save()}
}
function pilot(dt){
 let p=plane.position,dx=beacon.position.x-p.x,dz=beacon.position.z-p.z
 let angle=Math.atan2(dx,-dz),err=Math.atan2(sin(angle-flight.angle),cos(angle-flight.angle))
 let turn=pad?clamp((pad[0]/innerWidth-.5)*3,-1,1):(+keys.has('d')||+keys.has('arrowright'))-(+keys.has('a')||+keys.has('arrowleft'))
 let go=pad?1:keys.has('w')||keys.has('arrowup')?1:keys.has('s')||keys.has('arrowdown')?-.45:0
 flight.angle+=turn*dt*2.1;flight.v+=(go*(keys.has('shift')?32:16)-flight.v)*(1-Math.exp(-dt*4))
 let a=flight.angle,f=vec(sin(a),0,-cos(a))
 p.addScaledVector(f,dt*flight.v);p.x=clamp(p.x,-225,225);p.z=clamp(p.z,-200,200)
 let H=10
 for(let id in city.tiles){
 let [x,z]=pos(id),v=city.tiles[id],h=height(id)+({hub:22,lab:18,home:12,shop:8,gen:14,park:6,farm:3}[v.type]||4)+(v.n-1)*4
 if(districtAt(id))h=max(h,height(id)+[15,20,26][bay().sites.indexOf(districtAt(id))])
 H=max(H,h+3-max(0,hypot(x-p.x,z-p.z)-4)*1.1)
 }
 p.y+=(H+sin(flow*2)*.16-p.y)*(1-Math.exp(-dt*4))
 plane.rotation.set(-flight.v*.006,-a,-turn*.36,'YXZ')
 camera.position.copy(p).addScaledVector(f,-11);camera.position.y+=5.5
 camera.lookAt(p.clone().addScaledVector(f,6).add(vec(0,-3.2,0)))
 let distance=hypot(dx,dz),arrow=abs(err)<.2?'↑':err>0?'↱':'↰'
 $('#flight').innerHTML='<b style="color:#82ffe4">'+arrow+' '+round(distance*10)+' m</b>　'+buildingName(city.tiles[flight.dest])+'　配達 '+flight.count+'件<small>W 前進　A D 旋回　S 後退　／　画面の左右を長押し</small>'
 if(distance<4.5){
 city.coins+=120;flight.count++;chime(780);delivery(flight.dest);save()
 }
}
const grid=new A.Group();scene.add(grid)
for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
 let i=key(a,b);if(dist(i,'0,0')>4)continue
 let mesh=new A.Mesh(new A.RingGeometry(5.52,5.59,6,1,PI/6),new A.MeshBasicMaterial({color:0xafffff,transparent:true,opacity:.26,side:A.DoubleSide,depthWrite:false}))
 let [x,z]=pos(i);mesh.rotation.x=-PI/2;mesh.position.set(x,0,z);grid.add(mesh)
}
const signals=new A.InstancedMesh(geos.ball,mint,360)
signals.frustumCulled=false;scene.add(signals)
function trafficLayer(){
 let count=0
 for(let {path,num} of routes){
 if(selected&&!path.includes(selected))continue
 let freq=min(6,Math.ceil(num/10))
 for(let j=0;j<freq&&count<360;j++){
 let t=(flow*.41+j/freq)*(path.length-1)%(path.length-1),i=floor(t),p=t-i
 let a=path[i],b=path[i+1],[x,z]=pos(a),[X,Z]=pos(b),peak=dist(a,b)>1?21:1.2
 dummy.position.set(x+(X-x)*p,height(a)*(1-p)+height(b)*p+2.6+peak*sin(p*PI),z+(Z-z)*p)
 dummy.scale.setScalar(selected?.24:.13);dummy.updateMatrix();signals.setMatrixAt(count++,dummy.matrix)
 }}
 signals.count=count;signals.instanceMatrix.needsUpdate=true
}

let festival=-1
const flare=new A.InstancedMesh(geos.ball,neon,640)
scene.add(flare);flare.frustumCulled=false;flare.count=0
function showFestival(dt){
 if(festival<0)return
 festival+=dt;let count=0
 for(let i=0;i<8;i++){
 let time=festival-i*.55
 if(time<0||time>2.4)continue
 let x=cos(i*2.4)*22,z=sin(i*2.4)*18,y=15+6*hash(i)
 for(let j=0;j<80;j++){
 let a=j*2.4,b=1-j/40,r=(1-Math.exp(-time*2))*7*Math.sqrt(1-b*b)
 dummy.position.set(x+cos(a)*r,y+b*7*(1-Math.exp(-time*2))-time*time*2.1,z+sin(a)*r)
 dummy.scale.setScalar(.18*(1-time/2.4));dummy.updateMatrix()
 flare.setMatrixAt(count,dummy.matrix);flare.setColorAt(count++,C([gold,pink,aqua,white][i%4]))
 }}
 flare.count=count;flare.instanceMatrix.needsUpdate=true;if(flare.instanceColor)flare.instanceColor.needsUpdate=true
 if(festival>6.4)festival=-1
}
refresh();requestAnimationFrame(frame)
