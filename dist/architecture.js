'use strict'
// Model coordinates are relative to the deck. Static pieces share city batches.
function buildForm(v,x,y,z){
 const id=formKey(v),n=v.n,paint=v.color||0xd4eafa,teal=0x167287,leaf=0x75c762,wood=0x8e4433,glass=0x23577d
 const block=(u,h,w,a,b,c,col,lit=false,tilt=0)=>box(x+u,y+h,z+w,a,b,c,col,0,lit,tilt)
 const disc=(u,h,w,r,b,col,lit=false)=>cyl(x+u,y+h,z+w,r,b,col,lit)
 const orb=(u,h,w,r,b,d,col,lit=false)=>part('ball',x+u,y+h,z+w,r,b,d,col,0,lit)
 const line=(a,b,r,col,lit=false)=>beam(vec(x+a[0],y+a[1],z+a[2]),vec(x+b[0],y+b[1],z+b[2]),r,r,col,lit)
 const label=(txt,u,h,w,c)=>sign(x+u,y+h,z+w,txt,c,.82,2.4)
 function ring(u,h,w,r,col,vertical=false){
  const p=a=>[u+r*cos(a),h+(vertical?r*sin(a):0),w+(vertical?0:r*sin(a))]
  for(let j=0;j<20;j++)line(p(j*T/20),p((j+1)*T/20),.1,col,true)
 }
 function floors(u,w,width,depth,count,color,glow){
  for(let i=0;i<count;i++){
   const h=i*1.1
   block(u,h+.56,w,width,1.1,depth,color)
   block(u,h+.57,w,width+.04,.46,depth+.04,glow,true)
   block(u,h+1.04,w,width+.32,.14,depth+.32,paint)
  }
 }
 function hall(u,h,w,size,c){
  block(u,h+size*.58,w,size*1.8,size*1.14,size*1.4,wood)
  block(u,h+size*.64,w+size*.71,size*1.65,size*.67,.08,gold,true)
  for(let i=-2;i<=2;i++)block(u+i*.33*size,h+size*.62,w+size*.76,.07,size,.07,ink)
  part('roof',x+u,y+h+1.43*size,z+w,1.56*size,.74*size,1.3*size,c,PI/4)
 }
 switch(id){
 case 'tower':{
  const H=10+n*3
  floors(-.66,0,3.8,3.54,H,glass,0x69c8e4)
  floors(2.1,.4,1.44,2.87,H-5,teal,gold)
  for(let i of [-1,1])block(-.66+i*1.68,H*.55,1.83,.24,H*1.1,.25,paint)
  block(-.66,H*1.1+.54,0,2.8,1,2.7,ink)
  for(let u of [-1.5,.18]){disc(u,H*1.1+2,0,.06,3,white);disc(u,H*1.1+3.51,0,.12,.18,pink,true)}
  break}
 case 'villa':
  block(0,.43,-.4,6,.86,4.5,wood)
  for(let j=0;j<n+1;j++){
   let u=j%2?.55:-.55
   block(u,1.71+j*1.67,-.73,4.6,1.65,2.66,glass)
   block(u,1.72+j*1.67,.61,4,1,.04,gold,true)
   block(u,2.56+j*1.67,-.73,5.4,.27,3.62,paint)
  }
  block(0,.43,2.34,4.55,.7,1.52,white);block(0,.82,2.34,4.31,.09,1.32,aqua,true)
  tree(x-2.84,y,z+1,1.1);tree(x+2.77,y,z+1,.8);break
 case 'retro':
  for(let j of [-1,1])for(let i=-1;i<=1;i++)hall(2.15*i,0,j*1.58,.94,i===0?teal:ink)
  for(let j=1;j<n;j++)hall(0,j*1.62,-1.58,.94,red)
  disc(-2.8,1.95,0,.08,3.9,wood);disc(2.8,1.95,0,.08,3.9,wood)
  line([-2.8,3.8,0],[2.8,3.8,0],.05,ink)
  for(let i=-3;i<=3;i++)orb(i*.72,3.56,0,.2,.29,.2,i%2?gold:0xff6943,true)
  label('昭和',-2.9,1.86,2.44,'#b54a31');break
 case 'mall':{
  floors(0,0,5.6,4.6,3+n,wood,0xffcb82)
  const h=(3+n)*1.1
  for(let j=-2;j<=2;j++)block(j*1.28,h*.5,2.39,.23,h,.27,paint)
  block(0,h+.95,0,2,1.9,2,ink)
  part('round',x,y+h+1,z+1.05,.74,.12,.74,gold,0,true,PI/2)
  line([0,h+1,1.14],[0,h+1.54,1.14],.08,ink);line([0,h+1,1.14],[.41,h+.9,1.14],.08,ink)
  label('百貨店',2.27,3,2.7,'#832446');break}
 case 'neon':
  for(let i=0;i<5;i++){
   let u=(i%3-1)*2.23,w=i<3?-1.27:1.21,h=(i<3?7:3)+n-i%3
   floors(u,w,1.85,1.9,h,ink,[pink,aqua,0xbd7eff][i%3])
   label(['電脳','光','遊戯','音','未来'][i],u,h*1.1-.72,w+1.1,['#ce2084','#125db4','#7438bd'][i%3])
  }
  ring(2.25,4,1.46,1.18,pink,true);ring(2.25,4,1.46,.84,aqua,true)
  break
 case 'market':
  for(let i=-1;i<=1;i++){
   block(i*2.08,1.25,-1,2,2.5,3.53,teal)
   for(let side of [-1,1])part('box',x+i*2.08+side*.52,y+2.8,z-1,1.28,.2,3.9,i===0?paint:blue,0,false,0,-side*.48)
   for(let j=-2;j<=2;j++)block(i*2.08+.39*j,1.99,1.34,.39,.18,1.45,j%2?white:red,false,.32)
   block(i*2.08,.7,1.87,1.86,1.36,1.1,wood)
   for(let t=0;t<n+1;t++)orb(i*2.08-.63+t*.39,1.5,1.89,.16,.14,.42,aqua,true)
  }
  label('朝市',2.64,3.04,1.6,'#154e95');break
 case 'gen':
  for(let j=0;j<=n;j++){
   let u=j%2?1.78:-1.78,w=j<2?-1.24:1.24
   disc(u,1,w,1.28,2,teal);disc(u,2,w,1.36,.18,paint)
   ring(u,2.09,w,1.1,aqua)
   for(let side of [-1,1])block(u+side*1.17,2.88,w,.18,2,.27,ink)
   ring(u,3.69,w,1.2,aqua,true)
   spinPart={x:x+u,y:y+3.69,speed:.67,id:owner}
   for(let i=0;i<6;i++)line([u,3.69,w],[u+cos(i*T/6)*1.11,3.69+sin(i*T/6)*1.11,w],.21,paint)
   spinPart=null
  }
  label('潮力',0,2.04,2.42,'#16616e');break
 case 'solar':
  for(let j=0;j<n+2;j++)for(let i=-1;i<=1;i++){
   const u=i*2.21,w=(j-(n+1)/2)*1.22,h=1.35-j*.12
   disc(u,h*.5,w,.12,h,white)
   block(u,h,w,2.18,.14,1.18,paint,false,.35)
   for(let k=-1;k<=1;k++)block(u+k*.68,h+.1,w,.63,.05,1.07,0x294fa5,false,.35)
  }
  break
 case 'fusion':
  disc(0,1.28,0,3.25,2.56,ink);disc(0,2.64,0,3.44,.22,paint)
  orb(0,4.81,0,1.9,1.9,1.9,0xb690ff,true)
  for(let i=0;i<n+2;i++)ring(0,3.3+i*1.13,0,2.63,0x85ecff)
  for(let j=0;j<6;j++){
   const u=cos(j*T/6)*2.94,w=sin(j*T/6)*2.94
   line([u,2,w],[u*.67,7+n,w*.67],.44,paint)
   orb(u*.67,7+n,w*.67,.28,.28,.28,pink,true)
  }
  halos.add(x,y+5,z,6,0xbe8aff);break
 case 'factory':
  for(let i of [-1,1]){
   floors(i*1.57,0,2.72,4.6,3+n,teal,0x85ff98)
   kit.place('greenhouse',x+i*1.57,y+(3+n)*1.1,z,1.4,.7,1)
  }
  label('栽培',0,2.2,2.65,'#147047');break
 case 'fish':
  for(let i of [-1,1])for(let j of [-1,1]){
   const u=i*1.53,w=j*1.53
   disc(u,.7,w,1.48,1.4,teal);disc(u,1.4,w,1.47,.12,paint);disc(u,1.48,w,1.31,.1,0x28bccc,true)
   for(let k=0;k<3+n;k++)orb(u+.81*sin(k*1.46),1.56,w+.8*cos(k*1.46),.26,.12,.12,k%2?gold:red,true)
  }
  block(0,1.76,0,.44,.19,6.4,wood);label('養殖',0,3,0,'#164c89');break
 case 'garden':
  disc(0,3+n,0,.67,6+n*2,paint)
  for(let j=0;j<3+n;j++){
   const u=1.23*sin(j*2.3),w=1.23*cos(j*2.3),h=1.24+1.94*j
   disc(u,h,w,2.55,.46,teal);disc(u,h+.26,w,2.49,.13,leaf)
   ring(u,h-.22,w,2.54,aqua);tree(x+u*1.75,y+h+.3,z+w*1.75,.8,j%3===1)
  }
  break
 case 'aquarium':
  disc(0,1.4,0,3.38,2.8,teal);disc(0,2,0,3.42,.87,0x45dcff,true)
  orb(0,2.7,0,3.46,2+n*.56,3.46,0x3399d1)
  for(let i=0;i<4;i++)ring(0,2.81+i*.61,0,3.45-i*i*.117,paint)
  orb(0,5+n*.6,0,1.7,.61,.68,blue)
  for(let j of [-1,1])line([-1.21,5+n*.6,0],[-2.12,5+n*.6+j*.55,0],.39,blue)
  label('水族館',0,2.4,3.46,'#2757aa');break
 case 'wheel':{
  const r=3.48+n*.56,h=r+1.36
  for(let side of [-1,1])for(let j of [-1,1])line([side*2.4,0,j*1.53],[0,h,j*.27],.32,paint)
  ring(0,h,0,r,aqua,true);ring(0,h,0,r-.36,pink,true)
  for(let j=0;j<12;j++){
   const a=T*j/12,u=cos(a)*r,w=sin(a)*r
   spinPart={x,y:y+h,speed:.19,id:owner}
   line([0,h,0],[u,h+w,0],.073,white)
   spinPart={...spinPart,hang:true}
   block(u,h+w-.3,.45,.74,.77,.76,j%2?red:teal)
   block(u,h+w-.28,.46,.77,.34,.78,j%2?gold:aqua,true)
  }
  spinPart=null
  orb(0,h,0,.8,.8,.8,gold,true);break}
 case 'inn':
  for(let i=0;i<=n;i++)hall(0,1.52*i,-1,2.23-i*.23,ink)
  for(let j of [-1,1]){disc(j*1.26,.43,2.04,1.14,.86,wood);disc(j*1.26,.89,2.04,.99,.08,aqua,true)}
  tree(x-2.89,y,z+1.68,1,true);label('温泉',2.93,2.14,1.97,'#be3c39');break
 case 'robot':
  floors(0,-1.73,5,2.47,2+n,ink,0xff963a)
  for(let i of [-1,1]){
   disc(i*2.13,.63,1.54,.83,1.26,ink)
   line([2.13*i,1,1.54],[3*i,3.75,1.54],.72,0xf58630)
   orb(3*i,3.75,1.54,.56,.56,.56,paint)
   line([3*i,3.75,1.54],[1.04*i,3.07,1.54],.6,0xf58630)
   block(1.04*i,2.74,1.54,.53,.94,.56,ink)
  }
  block(0,1,1.54,1.5,1.56,1.5,paint);block(0,1.2,2.35,1.24,.34,.1,aqua,true);break
 case 'space':{
  const h=6+2*n
  disc(0,.51,0,3.45,1,ink);ring(0,1.02,0,3,aqua)
  disc(0,h*.5+1,0,1.18,h,paint)
  disc(0,h,0,1.2,.93,glass)
  part('cone',x,y+h+2.56,z,1.18,3.12,1.18,white)
  for(let i of [-1,1]){
   disc(i*1.58,h*.32+1,0,.49,h*.64,red)
   part('cone',x+i*1.58,y+h*.64+1.65,z,.49,1.3,.49,white)
   line([i*2.4,.9,-1.6],[i*2.4,h,-1.6],.29,ink)
   line([i*2.4,h,-1.6],[i*.8,h,0],.24,gold,true)
  }
  label('星港',0,4,1.2,'#174b8d');break}
 case 'deep':
  disc(0,1.55,0,2.34,3.1,teal)
  for(let j=0;j<3;j++){
   const a=j*T/3,u=2.52*cos(a),w=2.52*sin(a)
   orb(u,2,w,1.53,1.59,1.53,paint);disc(u,2,w,1.53,.43,aqua,true)
  }
  disc(0,3+n,0,.33,2+n*2,ink);ring(0,4+n*2,0,1.76,aqua)
  orb(0,4+n*2,0,.77,.77,.77,0x7295ff,true);break
 }
}

// Animate only the moving parts inside existing instanced batches.
let spinPart=null,spinning=[]
const turn=new THREE.Matrix4(),pose=new THREE.Matrix4()
function spinBuildings(){
 for(const {mesh,i,mat,motion:m} of spinning){
  if(!live[m.id]?.connected)continue
  const a=flow*m.speed,c=cos(a),s=sin(a),dx=mat.elements[12]-m.x,dy=mat.elements[13]-m.y
  if(m.hang)pose.copy(mat)
  else pose.multiplyMatrices(turn.makeRotationZ(a),mat)
  pose.setPosition(m.x+c*dx-s*dy,m.y+s*dx+c*dy,mat.elements[14])
  mesh.setMatrixAt(i,pose);mesh.instanceMatrix.needsUpdate=true
 }
}
function pairLights(){
 for(const [a,b] of edges){
  const pair=partnership(a,b)
  if(!pair)continue
  const [x,z]=pos(a),[u,w]=pos(b),tone=[0xff8668,0x68ffce,0xab8aff,0xffcb58][partnerships.indexOf(pair)]
  const strand=new A.Group();group.add(strand)
  for(let i=-3;i<=3;i++){
   const t=i*.072,h=1.76+7*t*t
   movable(strand,i%2?lamp:mint,(x+u)/2+(w-z)*t,(height(a)+height(b))/2+h,(z+w)/2-(u-x)*t,.21,.4,.21)
  }
  for(let i of [-1,1])cyl((x+u)/2+i*(w-z)*.24,(height(a)+height(b))/2+1.22,(z+w)/2-i*(u-x)*.24,.055,2.48,tone)
  districtMotion.push(t=>{
   strand.visible=!!(live[a]?.connected&&live[b]?.connected)
   strand.position.y=.09*sin(t*1.4)
  })
 }
}
