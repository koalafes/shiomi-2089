'use strict'
// Decode once at startup. Instancing lets hundreds of identical balcony
// floors share buffers, materials and the same draw call.
function prepareKit(THREE,geometry){
 const baked=new THREE.MeshLambertMaterial({vertexColors:true})
 const lights=new THREE.MeshBasicMaterial({vertexColors:true})
 const parts={},materials={},stripes=new Map()
 function bytes(s){return new DataView(Uint8Array.from(atob(s),ch=>ch.charCodeAt(0)).buffer)}
 for(let [name,[palette,vertices,faces]] of Object.entries(shiomiMeshes)){
  const v=bytes(vertices),f=bytes(faces),groups={}
  for(let j=0;j<f.byteLength;j+=7){
   const token=palette[f.getUint8(j+6)]
   const glow=token.startsWith('!'),paint=token.startsWith('?')
   const key=name+(token==='!48f8db'?'Stripe':paint?'Tint'+token.slice(1):glow?'Light':'Base')
   const set=groups[key]??={positions:[],colors:[],paint,glow,base:paint?parseInt(token.slice(1),16):0xffffff}
   const col=new THREE.Color('#'+token.slice(-6))
   for(let k=0;k<3;k++){
    const offset=6*f.getUint16(j+2*k,true)
    for(let n=0;n<3;n++)set.positions.push(v.getInt16(offset+2*n,true)/1000)
    if(!paint)set.colors.push(col.r,col.g,col.b)
   }
  }
  parts[name]=[]
  for(let [key,g] of Object.entries(groups)){
   const mesh=new THREE.BufferGeometry()
   mesh.setAttribute('position',new THREE.Float32BufferAttribute(g.positions,3))
   if(!g.paint)mesh.setAttribute('color',new THREE.Float32BufferAttribute(g.colors,3))
   mesh.computeVertexNormals()
   mesh.computeBoundingBox()
   geometry[key]=mesh
   if(!g.paint)materials[key]=g.glow?lights:baked
   parts[name].push({key,base:g.base,paint:g.paint,glow:g.glow})
  }
 }
 function place(name,x,y,z,w=1,h=1,d=1,angle=0,tint){
  for(let item of parts[name])
   part(item.key,x,y,z,w,h,d,item.paint&&tint?tint:item.base,angle)
 }
 function attach(root,name,roll=0,stripe){
  for(let item of parts[name]){
   let material=materials[item.key]
   if(item.key==='expressStripe'){
    const color=new THREE.Color(stripe).getHex()
    if(!stripes.has(color))stripes.set(color,new THREE.MeshBasicMaterial({color}))
    material=stripes.get(color)
   }
   let mesh=new THREE.Mesh(geometry[item.key],material)
   mesh.rotation.z=roll
   root.add(mesh)
  }
 }
 return {place,attach,materials}
}

// Draw the soft halo around lamps in a single transparent pass.
function harborLighting(THREE){
 const lamps=[],darkness={value:0}
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{darkness},
  vertexShader:`
   attribute vec4 source;
   attribute vec3 tint;
   varying vec2 point;
   varying vec3 rgb;
   void main(){
    point=position.xy;rgb=tint;
    vec4 v=modelViewMatrix*vec4(source.xyz,1.);
    v.xy+=position.xy*source.w;
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   varying vec2 point;
   varying vec3 rgb;
   uniform float darkness;
   void main(){
    float a=max(0.,1.-length(point));
    gl_FragColor=vec4(rgb,a*a*a*darkness);
   }`
 })
 let geometry
 function reset(){lamps.length=0;geometry?.dispose()}
 function add(x,y,z,size,color){lamps.push([x,y,z,size,...new THREE.Color(color).toArray()])}
 function finish(group){
  if(!lamps.length)return
  geometry=new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  geometry.setAttribute('source',new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(l=>l.slice(0,4))),4))
  geometry.setAttribute('tint',new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(l=>l.slice(4))),3))
  geometry.instanceCount=lamps.length
  const batch=new THREE.Mesh(geometry,material)
  batch.frustumCulled=false;group.add(batch)
 }
 return {add,reset,finish,darkness}
}
