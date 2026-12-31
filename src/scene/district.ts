import * as T from 'three'
import type {Building,Quality,XY} from '../types'
import {blocks,byId,plan,type Viewpoint} from '../records'
import {photographicObject} from './photo-objects'
import {buildStreetItems,type StreetItem} from './objects'
import {flowerBeds} from './gardens'
import {makeLandscape} from './landscape'
import {createVegetation} from './vegetation'
import {roadNetwork} from './junctions'
import {apron,ground,roadParts} from './streets'
import {housing} from './housing'
import {batches,releaseInstances,Surfaces} from './surfaces'
import {Daylight} from './light'
import {GroundAtlas} from './terrain'
import {distanceTo,deg,segmentDistance} from './math'
import {HousingLOD} from './lod'
import {RegionalPlate} from './region'
import {StreetVisibility} from './visibility'
import {shops} from './shops'
import {softContact} from './occlusion'
import type {Part} from './parts'

function geometryBatchKey(x:number,z:number){return [Math.round(x/23)*23,Math.round(z/23)*23] as XY}
const crossings=roadNetwork(plan.roads)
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
      const first=Math.max(0,t-111),last=Math.min(length,t+111)
      if(last<=first)continue
      const start=crop(first),end=crop(last)
      parts.push(...roadParts({...r,geometry:{width,points:[start,end]}},d<39&&width<11,
        {phase:first,startInset:Math.max(0,20-first),endInset:Math.max(0,20-(length-last))},crossings))
    }
  }
  return batches(parts,surfaces,cheap)
}

function objectHeight(b:Building){return b.kind==='residential'?14.5:b.kind==='mall'?7.62:4.07}
export class District {
  scene=new T.Scene()
  visibility=new StreetVisibility(plan.buildings)
  region?:RegionalPlate
  activeArea=''
  landscape=makeLandscape()
  surfaces:Surfaces
  renderer:T.WebGLRenderer
  light!:Daylight
  field!:GroundAtlas
  blooms=flowerBeds()
  veg:ReturnType<typeof createVegetation>
  housing!:HousingLOD
  stores!:ReturnType<typeof shops>
  backdrop!:T.Mesh
  roadGroup?:T.Group
  details?:T.Group
  private photoObjects=new Map<string,T.Group>()
  activePhotoObject=''
  ground?:T.Group
  nearId=''
  roadCenter=''
  prevShadows=false
  fixtures:{x:number;z:number;r:number;mesh:T.Group;simple:T.Group}[]=[]
  contact=softContact(blocks)
  ray=new T.Raycaster()
  proxy:T.Mesh[]=[]
  items=buildStreetItems()
  private visitorTargets:T.Mesh[]=[]
  highlight=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry()),new T.LineBasicMaterial({color:0xd66c31,transparent:true,opacity:.99}))
  selected?:Building
  quality:Quality
  software:boolean
  limited=false
  constructor(renderer:T.WebGLRenderer,quality:Quality,software:boolean){
    this.quality=quality;this.software=software
    this.renderer=renderer
    this.surfaces=new Surfaces(quality)
    this.veg=createVegetation(this.landscape.plants,quality,blocks)
  }
  async init(){
    performance.mark('seoul-layout-ready')
    await Promise.all([this.surfaces.ready,this.veg.ready])
    performance.mark('seoul-assets-ready')
    const {scene,surfaces}=this
    this.light=new Daylight(scene,this.renderer,surfaces)
    this.field=new GroundAtlas(blocks,plan.roads,surfaces,1310,this.quality==='high'?3072:2048)
    this.field.paint(this.light.dir)
    performance.mark('seoul-surface-ready')
    this.housing=new HousingLOD(plan.buildings,surfaces.textures)
    this.stores=shops(plan.facilities,surfaces)
    this.backdrop=new T.Mesh(new T.PlaneGeometry(3400,3400).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xa5a17e,toneMapped:false}))
    ;(this.backdrop.material as T.Material).onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\nif(vFogDepth>fogFar) discard;')
    }
    this.backdrop.renderOrder=5
    this.backdrop.position.y=-.13
    scene.add(this.blooms.mesh,this.field.pavement,this.field.mesh,this.housing.group,this.stores.group,this.veg.group,this.backdrop,this.contact)
    // Bin long utility circuits locally. A whole road must not force every
    // insulator and every metre of wire into the close geometry pass.
    const sectors=new Map<string,{x:number;z:number;parts:Part[];r:number}>()
    for(const o of this.landscape.objects)for(const p of o.parts){
      const x=Math.round(p[2]/57)*57,z=Math.round(p[4]/57)*57,key=x+','+z
      let s=sectors.get(key)
      if(!s){s={x,z,parts:[],r:0};sectors.set(key,s)}
      s.r=Math.max(s.r,Math.hypot(p[2]-x,p[4]-z)+Math.max(p[5],p[7])*.5)
      s.parts.push(p)
    }
    for(const o of sectors.values()){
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
    this.visitorTargets=[...this.proxy]
    for(const item of this.items){
      const mesh=new T.Mesh(proxyShape,material)
      const g=item.geometry
      mesh.scale.set(g.width,g.height,g.depth)
      mesh.position.set(g.x,g.bottom+g.height*.5,g.z)
      mesh.rotation.y=-g.angle*deg
      mesh.userData={item}
      mesh.updateMatrixWorld()
      this.visitorTargets.push(mesh)
    }
    performance.mark('seoul-geometry-ready')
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
  streetItemAt(camera:T.PerspectiveCamera,u:number,v:number):StreetItem|undefined{
    this.ray.setFromCamera(new T.Vector2(u*2-1,1-2*v),camera)
    const hit=this.ray.intersectObjects(this.visitorTargets,false)[0]
    if(hit&&hit.distance<16)return hit.object.userData.item
  }
  private photograph(view?:Viewpoint){
    const study=view&&'photo' in view?view.geometry:undefined
    const key=study?.overlay&&study.host?study.overlay+'@'+study.host:''
    if(key===this.activePhotoObject)return
    const host=study?.host&&byId.get(study.host)
    if(study?.overlay&&host&&!this.photoObjects.has(key)){
      const object=photographicObject(study.overlay,host)
      this.photoObjects.set(key,object)
      this.scene.add(object)
    }
    for(const [id,obj] of this.photoObjects)obj.visible=id===key
    this.activePhotoObject=key
    this.prevShadows=false
  }
  draw(camera:T.PerspectiveCamera|T.OrthographicCamera,motion:boolean,walking:boolean,regional=false,view?:Viewpoint) {
    const {x,y,z}=camera.position
    camera.updateMatrixWorld()
    const q=this.quality
    const ultra=q==='high'
    // Keep the physical envelope and street geometry live during GPU walks.
    // Software renderers get a lighter moving pass, then refine when idle.
    const sustained=motion&&!this.limited&&!this.software&&q!=='low'&&walking
    if(sustained)motion=false
    this.photograph(view)
    const detailed=!motion&&(walking||y<32)
    const cheap=q==='low'||(q==='balanced'&&this.software)
    const hidden=new Set<string>()
    const {scene,renderer,surfaces,light}=this
    const shadows=detailed
    if(regional&&!this.region){
      this.region=new RegionalPlate()
      scene.add(this.region.mesh)
    }
    if(this.region){
      this.region.mesh.visible=regional
      if(regional)this.region.paint(this.activeArea)
      this.field.mesh.visible=this.backdrop.visible=light.sky.visible=!regional
      ;(scene.background as T.Color).set(regional?'#eee9dc':light.dusk?0xdec0a3:0xd5dcdd)
    }
    if(detailed){
      // Select only close shells. Visibility of boundary candidates is conservative.
      const examining=!walking&&(!!view||('fov' in camera&&camera.fov<37))
      const pointsOfInterest=view&&'host' in view.geometry?[view.geometry.host]:
        view?.id==='look-end'?['unknown-A9']:view?.id==='look-alley'?['unknown-A1','unknown-A4']:[]
      const frustum=examining?new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)):null
      const near=plan.buildings.map((b,i)=>({b,i,d:distanceTo(b.geometry,x,z)}))
        .filter(({d,i})=>d<(examining?111:ultra?52:35)&&
          (!frustum||frustum.intersectsSphere(this.housing.shells[i].bounds)))
        .sort((a,b)=>Number(pointsOfInterest.includes(b.b.id))-Number(pointsOfInterest.includes(a.b.id))||a.d-b.d)
        .slice(0,ultra?5:2)
      for(const {b} of near)hidden.add(b.id)
      const key=[...hidden].sort().join('/')
      const [cx,cz]=geometryBatchKey(x,z)
      const subject=examining?near[0]?.b.geometry:undefined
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
        light.focus(subject?.x??cx,subject?.z??cz,ultra?56:48,q)
      }
    }
    renderer.shadowMap.enabled=shadows
    this.prevShadows=shadows
    for(const o of [this.ground,this.roadGroup,this.details])if(o)o.visible=detailed
    // Continue the road network beyond the detailed walkable patch.
    light.sky.geometry=motion?light.simpleSky:light.panorama
    this.field.closeUp(detailed,motion,y)
    this.contact.visible=!motion&&!regional
    this.highlight.visible=!!this.selected&&y>9
    for(const it of this.fixtures){
      const distance=Math.hypot(it.x-x,it.z-z)-it.r
      const show=y<65&&distance<(motion?47:113)
      const far=motion||y>36||distance>34
      it.mesh.visible=show&&!far
      it.simple.visible=show&&far&&y<52
    }
    const visibility=motion&&walking?this.visibility.set(x,z):undefined
    this.housing.update(camera,hidden,motion,light.dusk,visibility)
    this.veg.update(camera,motion,light.dusk,q,visibility)
    this.blooms.update(camera,motion)
    if(this.region)this.veg.group.visible=!regional
    this.stores.update(camera,motion)
    scene.environment=shadows&&!cheap?surfaces.env.get(light.dusk?'dusk':'day')!:null
    if(scene.fog instanceof T.Fog){
      // A slant distance includes the flight height. Avoid fogging out the
      // entire estate when looking vertically down from a high survey view.
      scene.fog.near=regional?6200:walking?10:Math.max(28,y*.82)
      scene.fog.far=regional?6500:walking?515:Math.max(869,y*.86+760)
    }
    renderer.render(scene,camera)
  }
}
