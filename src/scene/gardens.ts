import * as T from 'three'
import type {Footprint} from '../types'
import {gardens} from '../records'
import {deg,random,seedOf,world} from './math'
import {builder,type Part} from './parts'

// A recollection identifies garden benches in complexes 2–4. These are
// demonstrative arrangements, never coordinates read from the 1975 drawing.
type Garden=typeof gardens[number]
const beds=(g:Garden)=>{
  const {width,seat}=g.geometry
  const span=seat?(width-2.48)*.5:width
  return seat?[{span,u:-(1.24+span*.5)},{span,u:1.24+span*.5}]:[{span,u:0}]
}
export function landscaping(g:Garden){
  const f=g.geometry
  const parts:Part[]=[],footprints:Footprint[]=[]
  const add=builder(parts,f),rand=random(seedOf(g.id))
  const obstacle=(u:number,v:number,width:number,depth:number)=>{
    const [x,z]=world(f,u,v)
    footprints.push({x,z,width,depth,angle:f.angle})
  }
  if(f.seat){
    obstacle(0,.055,1.94,.63)
    // A low cast base and narrow hardwood slats. End caps, rails and
    // slat gaps preserve the scale even when viewed from above.
    add('cement','#c3b89e',0,.018,.15,2.51,.085,1.42)
    const paint=['#805534','#855537','#895939','#7d5131']
    const wood=()=>paint[Math.floor(rand()*paint.length)]
    const iron='#353d36'
    for(const s of [-1,1]){
      add('cement','#a3977f',s*.705,.082,.07,.285,.064,.67,'round')
      add('cement','#aea38d',s*.705,.236,.055,.174,.28,.494,'round')
      add('steel',iron,s*.705,.383,.064,.13,.043,.554)
      add('steel',iron,s*.705,.607,-.197,.047,.571,.054)
      add('steel',iron,s*.705,.102,.07,.26,.033,.48)
      add('matte','#736555',s*.705,.064,.086,.325,.009,.635)
    }
    for(let i=0;i<5;i++){
      add('timber',wood(),0,.426,-.125+i*.101,1.91,.046,.09,'round')
      for(const s of [-1,1])add('satin','#595747',s*.705,.45,-.125+i*.101,.016,.006,.016,'tube')
    }
    for(let i=0;i<3;i++){
      add('timber',wood(),0,.602+i*.117,-.15,1.91,.10,.042,'round')
      for(const s of [-1,1])add('satin',iron,s*.705,.602+i*.117,-.126,.017,.017,.008)
    }
  }
  for(const {span,u} of beds(g)){
    const d=f.depth
    add('earth','#574637',u,.069,0,span-.09,.178,d-.11)
    const bricks=Math.max(4,Math.round(span/.235))
    const colors=['#885b43','#975f42','#92583b','#946447','#915742']
    const red=()=>colors[Math.floor(rand()*colors.length)]
    for(const side of [-1,1]){
      add('cement','#907e65',u,.065,side*(d/2-.058),span-.01,.139,.097)
      for(let i=0;i<bricks;i++)
        add('cement',red(),u+span*((i+.5)/bricks-.5),.143+rand()*.006,side*(d/2-.058),span/bricks-.009,.109,.115,'round')
      for(let j=0;j<4;j++)
        add('cement',red(),u+side*(span/2-.058),.135+rand()*.012,(j-1.5)*(d-.23)/4,.115,.113,(d-.23)/4-.008)
    }
    obstacle(u,0,span,d)
  }
  return {parts,footprints}
}

type V=T.Vector3
/** A deterministic square metre of small composites, folded leaves and stems.
 * Shared by all the beds in the full exhibit. No image cutouts. */
function flowers(simple=false){
  const rand=random(5573)
  const positions:number[]=[],colors:number[]=[]
  const V=T.Vector3
  function tri(a:V,b:V,c:V,t:T.Color,f=.77){
    positions.push(...a.toArray(),...b.toArray(),...c.toArray())
    colors.push(t.r*f,t.g*f,t.b*f,t.r,t.g,t.b,t.r,t.g,t.b)
  }
  function blade(p:V,a:number,w:number,h:number,len:number,color:T.Color){
    const t=new V(Math.cos(a),0,Math.sin(a)),r=new V(-t.z,0,t.x)
    const tip=p.clone().addScaledVector(t,len);tip.y+=h
    const mid=p.clone().lerp(tip,.55);mid.y+=len*.24
    const left=mid.clone().addScaledVector(r,w),right=mid.clone().addScaledVector(r,-w)
    mid.y-=w*.41
    tri(p,left,mid,color,.32);tri(p,mid,right,color,.4)
    tri(mid,left,tip,color);tri(mid,tip,right,color)
  }
  const leafColors=['#5d7e35','#798733','#55732c','#677f35','#758742','#546836','#384d26']
  const petals=['#fff9db','#edafb4','#f2ccc7','#f4f0de','#c65063','#d8687d','#b74448']
  const green=new T.Color('#617332')
  const count=simple?3:6
  for(let i=0;i<(simple?9:34);i++){
    const foot=new V(((i%count)+rand())/count-.5,0,(Math.floor(i/count)+rand())/count-.5)
    for(let j=0;j<(simple?4:9);j++){
      blade(foot,j*2.39+rand(),(simple?.055:.01)+rand()*.013,.079+rand()*.183,.061+rand()*.128,new T.Color(leafColors[Math.floor(rand()*7)]))
    }
    const h=.192+.198*rand()
    const top=new V(foot.x+rand()*.199-.09,h,foot.z+rand()*.224-.12)
    const dir=top.clone().sub(foot).normalize()
    const side=new V(.003,0,-.002)
    tri(foot.clone().sub(side),top.clone().add(side),top.clone().sub(side),green)
    tri(foot.clone().sub(side),foot.clone().add(side),top.clone().add(side),green)
    for(let j=0;j<(simple?1:5);j++){
      blade(foot.clone().lerp(top,.16+j*.137),.3*i+j*2.4,.012,.04+rand()*.035,.046+rand()*.059,green)
    }
    if(rand()<.19)continue
    dir.x+=rand()-.5;dir.z+=rand()-.5;dir.normalize()
    const dx=dir.clone().cross(new V(0,0,-1)).normalize()
    const dz=dx.clone().cross(dir)
    const r=(simple?.052:.028)+rand()*.018,petal=new T.Color(petals[Math.floor(rand()*petals.length)])
    const pollen=new T.Color(rand()>.43?'#d79928':'#ecc348')
    const point=(a:number,q:number,h:number)=>top.clone().addScaledVector(dx,Math.cos(a)*r*q)
      .addScaledVector(dz,Math.sin(a)*r*q).addScaledVector(dir,h)
    const lobes=simple?4:8
    const da=Math.PI*2/lobes
    for(let j=0;j<lobes;j++){
      const a=da*j,peak=.004+.01*rand()
      const left=point(a,.94,peak),tip=point(a+da*.33,1.03,peak),right=point(a+da*.76,.9,peak)
      tri(top,tip,left,petal,.6)
      tri(top,right,tip,petal,.6)
      tri(top.clone().addScaledVector(dir,.009),point(a+da,.274,.0039),point(a,.274,.0039),pollen)
    }
  }
  const result=new T.BufferGeometry()
  result.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  result.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  result.computeVertexNormals()
  return result
}
export function flowerBeds(){
  const matrices:{x:number;z:number;m:T.Matrix4}[]=[]
  for(const g of gardens){
    const f=g.geometry,rng=random(seedOf(g.id))
    for(const {u,span} of beds(g)){
      const count=Math.max(1,Math.round((span-.21)/.96))
      for(let j=0;j<count;j++){
        const pitch=(span-.21)/count
        const [x,z]=world(f,u+((j+.5)-count*.5)*pitch,0)
        const m=new T.Matrix4().makeRotationY(-deg*f.angle+(rng()<.5?Math.PI:0))
        m.scale(new T.Vector3(pitch,.74+rng()*.32,f.depth-.22)).setPosition(x,.158,z)
        matrices.push({x,z,m})
      }
    }
  }
  const full=flowers(),coarse=flowers(true)
  const mesh=new T.InstancedMesh(full,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),matrices.length)
  mesh.name='체험용 꽃밭'
  mesh.receiveShadow=true
  mesh.frustumCulled=false
  const frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.45)
  function update(camera:T.PerspectiveCamera,moving:boolean){
    const p=camera.position
    mesh.visible=false
    if(p.y>32)return
    mesh.count=0
    mesh.geometry=moving?coarse:full
    const max=moving?13:43
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(vp)
    for(const {x,z,m} of matrices){
      sphere.center.set(x,.34,z)
      if(sphere.center.distanceToSquared(p)<max*max&&frustum.intersectsSphere(sphere))mesh.setMatrixAt(mesh.count++,m)
    }
    mesh.instanceMatrix.needsUpdate=mesh.visible=mesh.count>0
  }
  return {mesh,update}
}
