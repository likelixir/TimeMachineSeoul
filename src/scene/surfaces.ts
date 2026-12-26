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
      // One random value per sheet. World-space noise alone visibly cuts
      // through a single pane when two adjacent curtain treatments differ.
      program.vertexShader='varying float sheet;\n'+program.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        sheet=fract(sin(dot(instanceMatrix[3].xyz,vec3(13.549,45.151,23.1563)))*763.122);
      `)
      program.uniforms.twilight=twilight
      program.fragmentShader='varying float sheet;uniform float twilight;\n'+program.fragmentShader.replace('#include <opaque_fragment>', `
        // A distant wall proxy for the opposite row. This gives parallax
        // without a six-face reflection camera for every window on the site.
        vec3 ray=normalize(vSite-cameraPosition);
        vec3 glazingNormal=normalize(inverseTransformDirection(normal,viewMatrix));
        float oblique=pow(clamp(1.-abs(dot(ray,glazingNormal)),0.,1.),4.);
        vec3 reflected=reflect(ray,glazingNormal);
        float travel=21./max(.18,abs(dot(ray,glazingNormal)));
        vec3 hit=vSite+reflected*travel;
        float distortion=sin(vLocal.x*31.+sheet*18.+vLocal.y*.78)*.034;
        float height=hit.y+distortion;
        float skyView=smoothstep(13.7,14.44,height);
        float projection=dot(hit.xz,vec2(glazingNormal.z,-glazingNormal.x));
        vec2 tile=vec2(projection/2.88,(height-.50)/2.68);
        vec2 blur=clamp(fwidth(tile)*.86,.023,.42);
        vec2 opening=1.-smoothstep(vec2(.27)-blur,vec2(.27)+blur,abs(fract(tile)-.5));
        float otherWall=1.-opening.x*opening.y*.72;
        float soil=smoothstep(-.9,1.1,height);
        float awning=1.-smoothstep(.52,1.,vLocal.y)*.44;
        vec3 skylight=mix(vec3(.46,.65,.89),vec3(.77,.48,.33),twilight);
        vec3 nearby=mix(vec3(.22,.221,.206),vec3(.15,.104,.068),twilight);
        vec3 wall=mix(nearby*vec3(.48,.62,.40),nearby*otherWall,soil);
        float domestic=step(0.,vTile.z);
        float veil=(.68+.32*sheet)*awning;
        vec3 reflectedScene=mix(wall,skylight,skyView);
        #ifdef LAMBERT
          outgoingLight+=reflectedScene*(.165+.23*oblique)*veil;
        #else
          // The sky highlight is already supplied by the prefiltered HDR.
          outgoingLight+=wall*(.112+.14*oblique)*(1.-skyView)*veil;
        #endif
        outgoingLight+=domestic*veil*drape*vec3(.060,.051,.039)*(.35+.65*stripes)*(1.-.85*twilight);
        #include <opaque_fragment>
      `)
    }
    const panel=surface==='plaster'||surface==='cement'
    const finish=isGlass?`
      float trim=.045+.245*fract(sheet*5.6);
      float curtainEdge=abs(vLocal.x-.5)+.019*sin(vLocal.y*3.4+sheet*11.);
      float drape=step(.56,sheet)*smoothstep(trim,trim+.021,curtainEdge)*step(0.,vTile.z);
      float stripes=.5+.5*cos((112.+sheet*28.)*vLocal.x+(vLocal.y-.5)*2.7+sin(30.*vLocal.x));
      vec3 linen=mix(vec3(.29,.26,.19),vec3(.21,.23,.23),sheet);
      diffuseColor.rgb=mix(diffuseColor.rgb,linen*(.73+.27*stripes),drape*.79);
      diffuseColor.rgb*=.69+.31*vLocal.y;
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
    else if(key==='timber'){
      m=new T.MeshLambertMaterial()
      m.onBeforeCompile=p=>{
        p.vertexShader='varying vec2 wood;\n'+p.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec3 origin=instanceMatrix[3].xyz;
          wood=vec2(position.x*3.6,position.y+position.z)+vec2(origin.x,origin.y+origin.z)*41.;
        `)
        p.fragmentShader='varying vec2 wood;\n'+p.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float fibre=wood.y*19.+sin(wood.x*2.56)*.76+sin(wood.x*8.2+wood.y*5.)*.24;
          float grain=sin(fibre*6.)*.055+sin(fibre+sin(fibre*1.3))*.083;
          float minified=smoothstep(.008,.057,fwidth(wood.y));
          diffuseColor.rgb*=1.+(1.-minified)*grain;
        `)
      }
    }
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
