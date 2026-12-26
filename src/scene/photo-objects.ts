import * as T from 'three'
import type {Building} from '../types'
import {design,modules,roofY} from './housing'
import {random,seedOf,deg} from './math'

/**
 * Temporary annotations for the 1996 photograph, separate from the plan.
 * Coordinates are relative to the unnumbered example slab. The balcony's
 * module is the one used in housing.ts, not an assertion about a dwelling.
 */
const P=T.Vector3,up=new P(0,1,0)
export function photographicObject(kind:string,b:Building){
  const group=new T.Group()
  const g=b.geometry,rng=random(seedOf(kind+b.id))
  group.position.set(g.x,0,g.z)
  group.rotation.y=-g.angle*deg
  const bucket=new Map<string,{geo:T.BufferGeometry;material:T.Material;items:[T.Matrix4,T.Color][]}>()
  function add(key:string,geo:T.BufferGeometry,color:string,p:T.Vector3,s:T.Vector3,q=new T.Quaternion(),matte=false){
    let family=bucket.get(key)
    if(!family){
      const material=matte?new T.MeshLambertMaterial({side:T.DoubleSide}):
        new T.MeshStandardMaterial({roughness:key==='rods'?.56:.82,metalness:key==='rods'?.38:0})
      family={geo,material,items:[]};bucket.set(key,family)
    }
    family.items.push([new T.Matrix4().compose(p,q,s),new T.Color(color).multiplyScalar(.85+.24*rng())])
  }
  const shaft=new T.CylinderGeometry(1,1,1,10)
  function rod(a:T.Vector3,b:T.Vector3,r:number,color='#5b5c55'){
    const dir=b.clone().sub(a)
    const mid=a.clone().lerp(b,.5),scale=new P(r,dir.length(),r)
    add('rods',shaft,color,mid,scale,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
  }
  const n=modules(b),span=(g.width-.4)/n
  if(kind==='antenna'){
    group.name='1996년 사진 단서 · 안테나 연출'
    const u=-span*2.55,z=-.15,y=roofY+.118
    const pole=new P(u,y,z)
    rod(pole,new P(u,y+3.46,z),.032,'#8c9090')
    for(let k=0;k<3;k++){
      const a=2*Math.PI*k/3
      const base=new P(u+Math.cos(a)*1.15,y,z+Math.sin(a)*1.15)
      rod(base,new P(u,y+1.46,z),.012,'#59524a')
      rod(base,new P(base.x,y+.143,base.z),.086,'#55564c')
      rod(base,new P(u,y+2.79,z),.004,'#58544b')
    }
    for(const tier of [0,1]){
      const h=y+2.68+tier*.65,length=tier===0?2.59:1.94
      const dir=tier===0?-.19:1.19
      function at(s:number,d=0){
        return new P(u+s*Math.cos(dir)+d*Math.sin(dir),h+s*.11,z+s*Math.sin(dir)-d*Math.cos(dir))
      }
      rod(at(-length/2),at(length/2),.015,'#a8adab')
      const count=tier===0?8:12
      for(let i=0;i<count;i++){
        const x=i/(count-1)
        const wide=(tier===0?.694:.49)*(1.-.48*x)
        const off=length*(x-.5)
        rod(at(off,-wide),at(off,wide),.011,'#8d8d83')
        rod(at(off-.03),at(off+.03),.027,'#404142')
      }
      const tap=at(-.36)
      for(let i=0;i<7;i++){
        const pt=(t:number)=>tap.clone().lerp(new P(u,h-.18,z),t).addScaledVector(up,-.168*Math.sin(t*Math.PI))
        rod(pt(i/7),pt((i+1)/7),.008,'#2f312b')
      }
    }
    rod(new P(u+.045,y,z),new P(u+.045,y+2.68,z),.008,'#342d29')
  }
  if(kind==='planter'){
    group.name='1996년 사진 단서 · 난간 화분 연출'
    const bowl=new T.LatheGeometry([[0,0],[.119,0],[.129,.012],[.155,.203],[.17,.206],[.173,.244],[.15,.249],[.138,.231],[.129,.192],[0,.192]].map(p=>new T.Vector2(...p)),26)
    const soil=new T.CylinderGeometry(1,1,1,21)
    const bloom=new T.SphereGeometry(1,8,6)
    // The folded blade has two lobes, with darker colour away from the ridge.
    const blade=new T.BufferGeometry()
    blade.setAttribute('position',new T.Float32BufferAttribute([
      0,0,0,-.42,.028,.15,.42,.024,.15,-.5,.04,.48,0,.16,.46,.5,.038,.48,-.25,.035,.81,.25,.031,.81,0,-.04,1
    ],3))
    blade.setIndex([0,1,4,0,4,2,1,3,4,2,4,5,3,6,4,4,7,5,6,8,4,4,8,7])
    blade.computeVertexNormals()
    for(const [bay,floor] of [[1,2],[2,2],[2,3],[3,1]]){
      const direction=bay%2===0?1:-1
      const center=(bay-(n-1)/2)*span-direction*span*.2175
      const x=center+direction*span*.093
      const y=design.base+design.storey*floor+1.069
      const z=g.depth/2-.76+design.balcony-.149
      const cnt=bay===2&&floor===2?4:2
      for(let i=0;i<cnt;i++){
        const u=x+(i-(cnt-1)*.5)*.413
        const size=.69+rng()*.34,v=z+.18
        const clay=['#bd6845','#825341','#d2b99a','#b56744'][i]
        add('planters',bowl,clay,new P(u,y,v),new P(size,size,size))
        add('soil',soil,'#332821',new P(u,y+size*.207,v),new P(size*.139,.019,size*.139))
        for(const side of [-1,1]){
          const edge=u+side*.087
          rod(new P(edge,y-.012,z-.045),new P(edge,y-.012,z+.31),.013)
          rod(new P(edge,y-.21,z-.04),new P(edge,y-.012,z+.24),.009)
        }
        for(let j=0;j<16;j++){
          const a=j*2.4+u
          const rad=.038+rng()*.152
          const height=y+(.37+rng()*.25)*size
          const p=new P(u+Math.sin(a)*rad,height,v+Math.cos(a)*rad)
          rod(new P(u,y+size*.21,v),p,.0038,'#384929')
          for(let k=0;k<2;k++){
            const s=.093+.074*rng()
            const q=new T.Quaternion().setFromEuler(new T.Euler(-.72+rng()*.89,a+k*3.37,-.43+.86*rng(),'YXZ'))
            add('leaves',blade,rng()>.35?'#6c8237':'#485f30',p.clone().addScaledVector(up,-k*.067),new P(s*.68,s,s),q,true)
          }
          if(j%3===0){
            const col=['#b43038','#d05353','#e5d9b1','#c95348'][i]
            for(let k=0;k<6;k++){
              const q=k*Math.PI/3
              add('petals',bloom,col,new P(p.x+Math.cos(q)*.027,p.y+.039+rng()*.016,p.z+Math.sin(q)*.028),new P(.024,.02,.025),undefined,true)
            }
            add('petals',bloom,'#e8bb5f',p.clone().addScaledVector(up,.055),new P(.014,.014,.015),undefined,true)
          }
        }
      }
    }
  }
  for(const {geo,material,items} of bucket.values()){
    const mesh=new T.InstancedMesh(geo,material,items.length)
    for(const [i,[m,c]] of items.entries()){mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)}
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}
