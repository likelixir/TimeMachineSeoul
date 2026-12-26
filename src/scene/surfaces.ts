import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {Part, Surface, Shape} from './parts'
import {scales} from './parts'
import type {Quality} from '../types'

const root = import.meta.env.BASE_URL+'assets/pbr/'
const colorCache=new Map<string,T.Color>()
export function tint(value:string) {
  if (!colorCache.has(value)) colorCache.set(value,new T.Color(value))
  return colorCache.get(value)!
}

/** Metric, non-normalized UVs for instanced boxes. Texture rotation follows each local face. */
function metricUV(material:T.Material, scale:number, surface:Surface, transport:T.Texture, twilight:{value:number}) {
  material.customProgramCacheKey=()=>`metric-${scale}-${surface}`
  material.onBeforeCompile=(program)=>{
    program.vertexShader='varying vec3 vSite;\nvarying vec2 vLocal;\n'+program.vertexShader
    program.fragmentShader='varying vec3 vSite;\nvarying vec2 vLocal;\n'+program.fragmentShader
    program.uniforms.courtyard={value:transport}
    program.vertexShader='attribute float bakeSlot;\nvarying vec3 vTile;\n'+program.vertexShader
    program.fragmentShader='uniform sampler2D courtyard;\nvarying vec3 vTile;\n'+program.fragmentShader
    const isGlass=surface==='glass'
    const soil=surface==='earth'||surface==='asphalt'
    if(isGlass){
      program.uniforms.twilight=twilight
      program.fragmentShader='uniform float twilight;\n'+program.fragmentShader.replace('#include <opaque_fragment>', `
        // Narrow planar glazing. The low-cost material has no environment
        // probe. Use angle, height and an approximate opposite roofline to
        // estimate the fraction of sky seen in each sheet of glass.
        vec3 ray=normalize(vSite-cameraPosition);
        vec3 glazingNormal=normalize(inverseTransformDirection(normal,viewMatrix));
        vec3 reflected=reflect(ray,glazingNormal);
        float scale=1./max(.18,abs(dot(ray,glazingNormal)));
        float blockHeight=vSite.y+reflected.y*20.*scale;
        float skyView=smoothstep(13.56,14.,blockHeight);
        float oblique=pow(1.-abs(dot(ray,glazingNormal)),4.);
        float variation=.5+.5*sin(floor(vSite.y/2.68)*22.6+floor(vSite.x/3.1)*31.48+floor(vSite.z/2.65)*.71);
        float awning=1.-smoothstep(.69,1.,vLocal.y)*.36;
        float wave=sin(vLocal.x*23.+vSite.y*.78)*.054;
        float veil=.36+.64*variation+.077*wave;
        vec3 skylight=mix(vec3(.46,.65,.89),vec3(.77,.48,.33),twilight);
        vec3 nearby=mix(vec3(.18,.207,.208),vec3(.095,.067,.043),twilight);
        vec3 reflectedScene=mix(nearby,skylight,skyView);
        #ifdef LAMBERT
          outgoingLight+=reflectedScene*(.117+.23*oblique)*awning*veil;
        #else
          outgoingLight+=nearby*.029*awning*veil;
        #endif
        #include <opaque_fragment>
      `)
    }
    const panel=surface==='plaster'||surface==='cement'
    const finish=isGlass?`
      float shade=0.5+0.5*sin(floor(vSite.y/2.68)*8.351+floor(vSite.x/2.95)*9.1);
      float drape=step(0.63,shade)*smoothstep(.14,.16,abs(vLocal.x-.5));
      float stripes=0.5+0.5*cos(110.*vLocal.x+vLocal.y*1.3);
      diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.19,.166,.119)*(.67+.36*stripes),drape*.79);
      diffuseColor.rgb*=.66+.37*vLocal.y;
    `:soil?`
      vec3 patchColor=texture2D(map,vMapUv*.255+.11).rgb;
      diffuseColor.rgb*=mix(vec3(.86),vec3(1.14),clamp(patchColor.g*2.,0.,1.));
    `:panel?`
      // Faint dirt at the plinth. Glazing, not a floorplan, is being represented.
      float baseFalloff=.63+.37*smoothstep(.0,1.35,vSite.y);
      diffuseColor.rgb*=baseFalloff;
    `:''
    program.fragmentShader=program.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n'+finish)
    if(panel||isGlass)program.fragmentShader=program.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      if(vTile.z>-.5) {
        // Cycles neutral-sky occlusion and one indirect diffuse pass. They
        // replace part of the ambient term, never add a second direct light.
        vec2 baked=texture2D(courtyard,vTile.xy).rg;
        float sky=.24+.76*smoothstep(.0,1.,baked.r);
        vec3 bounce=vec3(1.04,.96,.85)*min(.22,baked.g*.72);
        reflectedLight.indirectDiffuse*=min(vec3(1.02),vec3(sky)+bounce);
        reflectedLight.indirectSpecular*=.5+.5*sky;
      }
    `)
    program.vertexShader=program.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    #ifdef USE_INSTANCING
    float f=normal.z>.7?0.:(normal.x>.7?1.:(normal.z<-.7?2.:(normal.x<-.7?3.:(normal.y>.7?4.:5.))));
    float index=max(0.,bakeSlot)*6.+f;
    vTile=vec3((vec2(mod(index,84.),floor(index/84.))+.138+uv*.724)/84.,bakeSlot);
    vSite=(instanceMatrix*vec4(position,1.)).xyz;vLocal=uv;
    vec3 sizeM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec2 sizeUV=abs(normal.y)>.55?sizeM.xz:(abs(normal.x)>.55?sizeM.zy:sizeM.xy);
    vec2 start=instanceMatrix[3].xz*vec2(.72,.55)+instanceMatrix[3].yy*vec2(.01,.44);
    vec2 surfUV=( (uv-0.5)*sizeUV + start )/${scale.toFixed(3)};
    #ifdef USE_MAP
      vMapUv=surfUV;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv=surfUV;
    #endif
    #ifdef USE_AOMAP
      vAoMapUv=surfUV;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv=surfUV;
    #endif
    #ifdef USE_METALNESSMAP
      vMetalnessMapUv=surfUV;
    #endif
    #endif`)
  }
}

/** Bevel just the longitudinal edges of shallow trim on low-power renderers. */
function lightBevel(){
  const shape=new T.Shape()
  shape.moveTo(-.4,-.5)
  for(const [y,z] of [[.4,-.5],[.5,-.47],[.5,.47],[.4,.5],[-.4,.5],[-.5,.47],[-.5,-.47]])
    shape.lineTo(y,z)
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1})
  g.translate(0,0,-.5).rotateY(Math.PI/2).rotateX(Math.PI/2)
  const pos=g.getAttribute('position'),uv=g.getAttribute('uv')
  for(let j=0;j<pos.count;j++)uv.setXY(j,pos.getX(j)+.5,pos.getZ(j)+.5)
  return g
}

export class Surfaces {
  bevel=lightBevel()
  textures = new Map<string,T.Texture>()
  twilight={value:0}
  shapes:Record<Shape,T.BufferGeometry>={box:new T.BoxGeometry(),round:new RoundedBoxGeometry(1,1,1,1,.026),tube:new T.CylinderGeometry(.5,.5,1,9)}
  materials=new Map<string,T.Material>()
  env=new Map<string,T.DataTexture>()
  ready:Promise<void>
  quality:Quality
  constructor(quality:Quality) {
    this.quality=quality
    this.ready=this.load()
  }
  async load() {
    const loader=new T.TextureLoader()
    const names=Object.keys(scales).flatMap(k=>[k,k+'-orm',k+'-n'])
    await Promise.all([...names,'day','dusk','facade-south','facade-north','facade-west','facade-tiles'].map(async name=>{
      const t=await loader.loadAsync(root+name+'.webp')
      if(!name.endsWith('-n')&&!name.endsWith('-orm')) t.colorSpace=T.SRGBColorSpace
      if(name==='day'||name==='dusk') t.mapping=T.EquirectangularReflectionMapping
      else {
        t.wrapS=t.wrapT=T.RepeatWrapping
        t.anisotropy=4
      }
      t.name=name
      this.textures.set(name,t)
    }))
    const courtyard=await loader.loadAsync(root+'courtyard.webp')
    courtyard.generateMipmaps=false
    courtyard.minFilter=T.LinearFilter
    this.textures.set('courtyard',courtyard)
    await Promise.all(['day','dusk'].map(async name=>{
      const h=await new HDRLoader().loadAsync(root+name+'.hdr')
      h.mapping=T.EquirectangularReflectionMapping
      this.env.set(name,h)
    }))
  }
  get(key:Surface,cheap=false) {
    const lite=cheap||this.quality==='low'
    const id=key+(lite?'-lite':'')
    const found=this.materials.get(id)
    if(found)return found
    let m:T.Material
    if(key==='dark') m=new T.MeshBasicMaterial({color:0xffffff})
    else if(!(key in scales)) {
      m=key==='satin'&&!lite?new T.MeshStandardMaterial({roughness:.48,metalness:.33}):new T.MeshLambertMaterial()
    }else{
      const map=this.textures.get(key)!
      if(lite) m=new T.MeshLambertMaterial({map})
      else {
        const orm=this.textures.get(key+'-orm')!
        m=new T.MeshStandardMaterial({
          map, normalMap:this.textures.get(key+'-n'), normalScale:new T.Vector2(.56,.56),
          aoMap:orm,aoMapIntensity:.76, roughnessMap:orm, metalnessMap:orm, roughness:1, metalness:1,
          envMapIntensity:key==='glass'?2.55:.25
        })
      }
      metricUV(m,scales[key as keyof typeof scales],key,this.textures.get('courtyard')!,this.twilight)
    }
    m.name=id
    this.materials.set(id,m)
    return m
  }
  dispose() {
    for(const m of this.materials.values())m.dispose()
    for(const t of [...this.textures.values(),...this.env.values()])t.dispose()
    this.bevel.dispose()
    for(const g of Object.values(this.shapes))g.dispose()
  }
}

export function batches(parts:Part[],surfaces:Surfaces,cheap=false) {
  const group=new T.Group()
  const buckets=new Map<string,Part[]>()
  for(const p of parts){
    const key=p[0]+p[9]
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key)!.push(p)
  }
  const m=new T.Matrix4(), v=new T.Vector3()
  for(const items of buckets.values()){
    const [surface,,,,,,,,,shape]=items[0]
    let geo=(cheap||surfaces.quality==='low')&&shape==='round'?surfaces.bevel:surfaces.shapes[shape]
    if(surface in scales) {
      geo=geo.clone()
      geo.userData.own=true
      const slots=Float32Array.from(items,p=>p[10]??-1)
      geo.setAttribute('bakeSlot',new T.InstancedBufferAttribute(slots,1))
    }
    const mesh=new T.InstancedMesh(geo,surfaces.get(surface,cheap),items.length)
    mesh.name=surface+' '+shape
    for(let i=0;i<items.length;i++){
      const [,color,x,y,z,w,h,d,a]=items[i]
      m.makeRotationY(-a)
      if(items[i][11])m.multiply(new T.Matrix4().makeRotationZ(items[i][11]!))
      mesh.setMatrixAt(i,m.scale(v.set(w,h,d)).setPosition(x,y,z))
      mesh.setColorAt(i,tint(color))
    }
    mesh.castShadow=surface!=='dark'&&surface!=='asphalt'&&surface!=='earth'&&surface!=='trim'
    mesh.receiveShadow=surface!=='dark'
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
  return group
}

export function releaseInstances(g:T.Object3D){
  g.traverse(obj=>{if(obj instanceof T.InstancedMesh){obj.dispose();if(obj.geometry.userData.own)obj.geometry.dispose()}})
  g.removeFromParent()
}
