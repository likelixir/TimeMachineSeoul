import * as T from 'three'
import type {Quality} from '../types'
import type {Surfaces} from './surfaces'

export function setupRenderer(canvas:HTMLCanvasElement,aa=true){
  const renderer=new T.WebGLRenderer({canvas,antialias:aa,alpha:false,powerPreference:'high-performance'})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.08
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
  dusk=false
  dir=new T.Vector3()
  constructor(scene:T.Scene,renderer:T.WebGLRenderer,surfaces:Surfaces){
    this.scene=scene;this.renderer=renderer;this.surfaces=surfaces
    scene.add(this.hemi,this.sun,this.sun.target)
    this.sun.castShadow=true
    this.set(false)
  }
  set(dusk:boolean){
    this.dusk=dusk
    const name=dusk?'dusk':'day'
    this.dir.fromArray(dusk?[-.82,.31,.50]:[-.52,.71,.48]).normalize()
    this.scene.background=this.surfaces.textures.get(name)!
    this.scene.environment=this.surfaces.env.get(name)!
    this.scene.environmentIntensity=dusk?.58:.62
    this.scene.backgroundIntensity=1.08
    this.scene.fog=new T.FogExp2(dusk?0xeac0a4:0xdedfd6,.0016)
    this.sun.color.set(dusk?'#ffb574':'#fff0d3')
    this.sun.intensity=dusk?2.3:2.6
    this.hemi.color.set(dusk?'#e6e7ff':'#e3edff')
    this.hemi.groundColor.set(dusk?'#efb499':'#e1b689')
    this.hemi.intensity=dusk?1.04:1.45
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
    s.bias=-.00023
    s.normalBias=radius*.0009
    s.radius=1.7
    this.renderer.shadowMap.needsUpdate=true
  }
}
