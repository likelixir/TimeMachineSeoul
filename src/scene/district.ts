import * as T from 'three'
import type {Building,Quality,XY} from '../types'
import {blocks,plan} from '../records'
import {makeLandscape} from './landscape'
import {createVegetation} from './vegetation'
import {apron,ground,roadParts} from './streets'
import {housing} from './housing'
import {batches,releaseInstances,Surfaces} from './surfaces'
import {Daylight} from './light'
import {GroundAtlas} from './terrain'
import {distanceTo,deg,segmentDistance} from './math'
import {HousingLOD} from './lod'
import {shops} from './shops'
import {softContact} from './occlusion'
import type {Part} from './parts'

function geometryBatchKey(x:number,z:number){return [Math.round(x/23)*23,Math.round(z/23)*23] as XY}
function roadsAround(x:number,z:number,surfaces:Surfaces,cheap:boolean) {
  const parts:Part[]=[]
  for(const r of plan.roads){
    const {points,width}=r.geometry
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j]
      const d=segmentDistance(x,z,a,b)
      if(d>92+width*.5)continue
      const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
      const t=((x-a[0])*dx+(z-a[1])*dz)/length
      const crop=(at:number):XY=>[a[0]+dx*at/length,a[1]+dz*at/length]
      const start=crop(Math.max(0,t-111)),end=crop(Math.min(length,t+111))
      parts.push(...roadParts({...r,geometry:{width,points:[start,end]}},d<39&&width<11))
    }
  }
  return batches(parts,surfaces,cheap)
}

function objectHeight(b:Building){return b.kind==='residential'?14.5:b.kind==='mall'?7.62:4.07}
export class District {
  scene=new T.Scene()
  landscape=makeLandscape()
  surfaces:Surfaces
  renderer:T.WebGLRenderer
  light!:Daylight
  field!:GroundAtlas
  veg:ReturnType<typeof createVegetation>
  housing!:HousingLOD
  stores!:ReturnType<typeof shops>
  backdrop!:T.Mesh
  roadGroup?:T.Group
  details?:T.Group
  ground?:T.Group
  nearId=''
  roadCenter=''
  prevShadows=false
  fixtures:{x:number;z:number;r:number;mesh:T.Group;simple:T.Group}[]=[]
  contact=softContact(blocks)
  ray=new T.Raycaster()
  proxy:T.Mesh[]=[]
  highlight=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry()),new T.LineBasicMaterial({color:0xd66c31,transparent:true,opacity:.99}))
  selected?:Building
  quality:Quality
  software:boolean
  constructor(renderer:T.WebGLRenderer,quality:Quality,software:boolean){
    this.quality=quality;this.software=software
    this.renderer=renderer
    this.surfaces=new Surfaces(quality)
    this.veg=createVegetation(this.landscape.plants,quality,blocks)
  }
  async init(){
    await Promise.all([this.surfaces.ready,this.veg.ready])
    const {scene,surfaces}=this
    this.light=new Daylight(scene,this.renderer,surfaces)
    this.field=new GroundAtlas(blocks,plan.roads,surfaces,1310,this.quality==='high'?3072:2048)
    this.field.paint(this.light.dir)
    this.housing=new HousingLOD(plan.buildings,surfaces.textures)
    this.stores=shops(plan.facilities,surfaces)
    this.backdrop=new T.Mesh(new T.PlaneGeometry(3400,3400).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xa5a17e,toneMapped:false}))
    this.backdrop.position.y=-.13
    scene.add(this.field.mesh,this.housing.group,this.stores.group,this.veg.group,this.backdrop,this.contact)
    for(const o of this.landscape.objects){
      const mesh=batches(o.parts,surfaces,true)
      const simple=batches(o.parts.flatMap((p):Part[]=>{
        // Retain the silhouettes and the collision boundaries. Wire and spindle detail
        // are well under a pixel at reduced resolution.
        if(p[0]==='trim'||p[5]<.025||p[7]<.025)return []
        if(p[9]==='tube'&&p[6]<2.5)return []
        const simple:Part=[...p];simple[0]='matte';simple[9]='box'
        return [simple]
      }),surfaces,true)
      scene.add(mesh,simple)
      this.fixtures.push({...o,mesh,simple})
    }
    this.highlight.visible=false
    scene.add(this.highlight)
    const proxyShape=new T.BoxGeometry(),material=new T.MeshBasicMaterial({side:T.DoubleSide})
    for(const b of blocks){
      const mesh=new T.Mesh(proxyShape,material)
      const f=b.geometry,h=objectHeight(b)
      mesh.scale.set(f.width,h,f.depth)
      mesh.position.set(f.x,h/2,f.z)
      mesh.rotation.y=-f.angle*deg
      mesh.userData={block:b}
      mesh.updateMatrixWorld()
      this.proxy.push(mesh)
    }
  }
  setQuality(quality:Quality){
    if(quality===this.quality)return
    this.surfaces.quality=quality;this.quality=quality
    this.roadCenter='';this.nearId=''
    if(this.details)releaseInstances(this.details)
    if(this.ground)releaseInstances(this.ground)
    this.details=undefined;this.ground=undefined
    this.prevShadows=false
  }
  setDusk(value:boolean){
    this.light.set(value)
    this.field.paint(this.light.dir,value)
    this.prevShadows=false
  }
  select(block?:Building){
    this.selected=block
    if(!block){this.highlight.visible=false;return}
    const {x,z,width,angle,depth}=block.geometry,h=objectHeight(block)
    this.highlight.position.set(x,h/2,z)
    this.highlight.scale.set(width+.32,h+.21,depth+.42)
    this.highlight.rotation.y=-angle*deg
  }
  pick(camera:T.PerspectiveCamera,u:number,v:number){
    this.ray.setFromCamera(new T.Vector2(u*2-1,1-2*v),camera)
    return this.ray.intersectObjects(this.proxy,false)[0]?.object.userData.block as Building|undefined
  }
  draw(camera:T.PerspectiveCamera,motion:boolean,walking:boolean) {
    const {x,y,z}=camera.position
    camera.updateMatrixWorld()
    const q=this.quality
    const ultra=q==='high'
    const detailed=!motion&&(walking||y<32)
    const cheap=q==='low'||(q==='balanced'&&this.software)
    const hidden=new Set<string>()
    const {scene,renderer,surfaces,light}=this
    const shadows=detailed&&q!=='low'
    if(detailed){
      // Select only close shells. Visibility of boundary candidates is conservative.
      const near=plan.buildings.map(b=>({b,d:distanceTo(b.geometry,x,z)}))
        .filter(({d})=>d<(ultra?52:35)).sort((a,b)=>a.d-b.d).slice(0,ultra?5:2)
      for(const {b} of near)hidden.add(b.id)
      const key=[...hidden].sort().join('/')
      const [cx,cz]=geometryBatchKey(x,z)
      let changed=false
      if(this.nearId!==key||!this.details){
        if(this.details)releaseInstances(this.details)
        const parts=near.flatMap(({b})=>[...housing(b),...apron(b)])
        this.details=batches(parts,surfaces,cheap)
        this.nearId=key
        scene.add(this.details)
        changed=true
      }
      if(this.roadCenter!==cx+','+cz){
        if(this.roadGroup)releaseInstances(this.roadGroup)
        this.roadGroup=roadsAround(cx,cz,surfaces,cheap)
        this.roadCenter=cx+','+cz
        scene.add(this.roadGroup)
        changed=true
      }
      if(!this.ground){this.ground=batches(ground(true),surfaces,cheap);scene.add(this.ground)}
      if(changed||!this.prevShadows){
        light.focus(cx,cz,ultra?56:48,q)
      }
    }
    renderer.shadowMap.enabled=shadows
    this.prevShadows=shadows
    for(const o of [this.ground,this.roadGroup,this.details])if(o)o.visible=detailed
    // Continue the road network beyond the detailed walkable patch.
    this.field.inner.value=detailed?64:0
    this.field.mesh.position.y=detailed?.115:.001
    this.contact.visible=!motion
    this.highlight.visible=!!this.selected&&y>9
    for(const it of this.fixtures){
      const show=y<65&&Math.hypot(it.x-x,it.z-z)<it.r+(motion?47:113)
      const far=motion||y>36
      it.mesh.visible=show&&!far
      it.simple.visible=show&&far&&y<52
    }
    this.housing.update(camera,hidden,motion,light.dusk)
    this.veg.update(camera,motion,light.dusk,q)
    this.stores.update(camera,motion)
    scene.environment=shadows&&!cheap?surfaces.env.get(light.dusk?'dusk':'day')!:null
    if(scene.fog instanceof T.Fog){
      // A slant distance includes the flight height. Avoid fogging out the
      // entire estate when looking vertically down from a high survey view.
      scene.fog.near=walking?10:Math.max(28,y*.82)
      scene.fog.far=walking?515:Math.max(869,y*.86+760)
    }
    renderer.render(scene,camera)
  }
}
