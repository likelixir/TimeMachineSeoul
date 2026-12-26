import * as T from 'three'
import {HousingLOD} from './scene/lod'
import {GroundAtlas} from './scene/terrain'
import {softContact} from './scene/occlusion'
import {sample,pose,pair} from './scene/slice'
import {Surfaces,batches} from './scene/surfaces'
import {createVegetation} from './scene/vegetation'
import {setupRenderer,Daylight} from './scene/light'
import type {Quality} from './types'

async function run(){
  const qs=new URLSearchParams(location.search)
  const q=qs.get('q') as Quality ||'high'
  const renderer=setupRenderer(document.querySelector('canvas')!)
  renderer.setSize(innerWidth,innerHeight,false)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,innerWidth/innerHeight,.07,2300)
  const {x,z,yaw,pitch}=pose
  camera.position.set(x,1.6,z)
  camera.rotation.set(pitch,-yaw,0,'YXZ')
  const surfaces=new Surfaces(q)
  const {parts,plants,fixtures,lane}=sample()
  const veg=createVegetation(plants,q)
  await Promise.all([surfaces.ready,veg.ready])
  const light=new Daylight(scene,renderer,surfaces)
  light.focus(-211,-216,40,q)
  const block=batches(parts,surfaces)
  const motion=new T.Group()
  const lod=new HousingLOD(pair,surfaces.textures)
  const field=new GroundAtlas(pair,[lane],surfaces,240,1024,[-206,-216])
  field.paint(light.dir)
  motion.add(lod.group,field.mesh,batches(fixtures,surfaces,true))
  scene.add(motion)
  const measured=block.children.flatMap(o=>{
    const uv=(o as T.InstancedMesh).geometry.getAttribute('bakeSlot')
    return uv?[{uv,saved:uv.array.slice()}]:[]
  })
  scene.add(block,veg.group,softContact(pair))
  const gl=renderer.getContext()
  function render(preset='base'){
    renderer.toneMapping=preset==='agx'?T.AgXToneMapping:T.ACESFilmicToneMapping
    const twilight=preset==='dusk'
    if(light.dusk!==twilight){
      light.set(twilight);light.focus(-211,-216,40,q)
      field.paint(light.dir,twilight)
    }
    camera.position.set(x,1.6,z)
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    for(const {uv,saved} of measured){
      if(preset==='flat')uv.array.fill(-1)
      else uv.array.set(saved)
      uv.needsUpdate=true
    }
    if(preset==='front'){
      camera.position.set(-221,1.6,-209)
      camera.rotation.set(.25,-.44,0,'YXZ')
    }
    if(preset==='rear'){
      camera.position.set(-201,1.6,-220)
      camera.rotation.set(.25,-2.7,0,'YXZ')
    }
    const start=performance.now()
    const fast=preset==='moving'
    block.visible=!fast;motion.visible=fast
    camera.updateMatrixWorld()
    veg.update(camera,fast,light.dusk)
    if(fast){
      lod.update(camera,new Set(),true,light.dusk)
      renderer.shadowMap.enabled=false
    }else renderer.shadowMap.enabled=true
    renderer.render(scene,camera)
    gl.readPixels(10,10,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    return {ms:performance.now()-start,gl:gl.getError(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
  }
  const stats=render()
  Object.assign(window,{slice:{render,stats,data:{parts,plants,pose,eye:1.6,fov:camera.fov,sun:light.dir.toArray()},readyMs:performance.now()}})
}
run()
