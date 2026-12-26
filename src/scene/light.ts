import * as T from 'three'
import type {Quality} from '../types'
import type {Surfaces} from './surfaces'

export function setupRenderer(canvas:HTMLCanvasElement,aa=true){
  const renderer=new T.WebGLRenderer({canvas,antialias:aa,alpha:false,powerPreference:'high-performance'})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.0
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  return renderer
}
export class Daylight {
  hemi=new T.HemisphereLight()
  sun=new T.DirectionalLight()
  scene:T.Scene
  renderer:T.WebGLRenderer
  surfaces:Surfaces
  panorama=new T.SphereGeometry(1450,48,26)
  simpleSky=new T.SphereGeometry(1450,18,10)
  sky=new T.Mesh(this.panorama,new T.MeshBasicMaterial({side:T.BackSide,toneMapped:false,fog:false,depthWrite:false}))
  dusk=false
  dir=new T.Vector3()
  constructor(scene:T.Scene,renderer:T.WebGLRenderer,surfaces:Surfaces){
    this.scene=scene;this.renderer=renderer;this.surfaces=surfaces
    // Fade the bottom of the panorama into the same aerial perspective as the site.
    // The panorama itself has no survey coordinates.
    const haze={value:new T.Color()}
    this.sky.material.onBeforeCompile=shader=>{
      shader.uniforms.haze=haze
      shader.vertexShader='varying float elevation;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nelevation=position.y/1450.0;')
      shader.fragmentShader='varying float elevation;\nuniform vec3 haze;\n'+shader.fragmentShader.replace('#include <map_fragment>',
        `#include <map_fragment>
        float aerial=smoothstep(1.7,52.0,cameraPosition.y);
        // At altitude the visible horizon is below eye level. Fade into
        // atmospheric perspective at the same distance as the ground.
        float slope=clamp(cameraPosition.y/max(869.,cameraPosition.y*.86+760.),0.,.65);
        float mist=1.-smoothstep(-slope*.72+.002, .037-slope*.20, elevation);
        diffuseColor.rgb=mix(diffuseColor.rgb,haze,.115+.885*mist*(.15+.85*aerial));`)
    }
    this.sky.renderOrder=100
    this.sky.frustumCulled=false
    this.sky.onBeforeRender=(_r,_s,camera)=>{
      this.sky.matrixWorld.identity().setPosition(camera.position)
      if(scene.fog)haze.value.copy(scene.fog.color)
    }
    scene.add(this.hemi,this.sun,this.sun.target,this.sky)
    this.sun.castShadow=true
    this.set(false)
  }
  set(dusk:boolean){
    this.dusk=dusk
    this.surfaces.twilight.value=dusk?1:0
    const name=dusk?'dusk':'day'
    this.dir.fromArray(dusk?[-.82,.31,.50]:[.65,.67,.48]).normalize()
    const map=this.surfaces.textures.get(name)!
    map.mapping=T.UVMapping;map.repeat.x=-1;map.offset.x=1
    this.sky.material.map=map
    this.scene.background=new T.Color(dusk?0xdec0a3:0xd5dcdd)
    this.scene.environment=this.surfaces.env.get(name)!
    this.scene.environmentIntensity=dusk?.58:.62
    this.scene.backgroundIntensity=1.0
    this.scene.fog=new T.Fog(dusk?0xeac0a4:0xc7d0cb,18,635)
    this.sun.color.set(dusk?'#ffb574':'#fff0d6')
    this.sun.intensity=dusk?3.2:4.05
    this.hemi.color.set(dusk?'#e6e7ff':'#cce0f5')
    this.hemi.groundColor.set(dusk?'#efb499':'#e0c8ab')
    this.hemi.intensity=dusk?.96:1.08
    this.renderer.shadowMap.needsUpdate=true
  }
  focus(x:number,z:number,radius:number,q:Quality){
    const res=q==='high'?2048:q==='balanced'?1536:768
    const {shadow:s,target}=this.sun
    if(s.mapSize.x!==res){
      s.mapSize.set(res,res)
      if(s.map){s.map.dispose();s.map=null}
    }
    Object.assign(s.camera,{near:1,far:radius*5+60,left:-radius,right:radius,top:radius,bottom:-radius})
    s.camera.updateProjectionMatrix()
    target.position.set(x,5,z)
    this.sun.position.copy(target.position).addScaledVector(this.dir,radius*2.2+30)
    s.bias=-.00008
    s.normalBias=radius*.00059
    s.radius=1.7
    this.renderer.shadowMap.needsUpdate=true
  }
}
