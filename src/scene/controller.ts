import * as T from 'three'
import type {Building,Mode,Quality,WalkPose,XY} from '../types'
import {blocks,routes,startPose,groundPose,region,type PhotoView,type Route,type Viewpoint,type Detail} from '../records'
import type {StreetItem} from './objects'
import {District} from './district'
import {setupRenderer} from './light'
import {along,eyeHeight,lengthOf} from './movement'
import {clamp,distanceTo} from './math'
import {MotionBudget} from './adaptive'

interface Orbit {x:number;z:number;yaw:number;tilt:number;distance:number;eyeTarget?:number;lens?:number;sourceEye?:number[]}
const reset=(small=false):Orbit=>({x:small?-36:-69,z:small?-80:-90,yaw:.645,tilt:small?.296:.285,distance:small?280:187})
export interface FrameInfo {
  x:number;z:number;y:number;yaw:number;pitch:number
  mode:Mode;quality:Quality;dusk:boolean;moving:boolean;calls:number;triangles:number;viewpoint?:string;detail?:string
  regional:boolean;area?:string
  width:number;height:number;selected?:string;route?:string;progress:number;playing:boolean
}
export class Museum {
  canvas:HTMLCanvasElement
  renderer:T.WebGLRenderer
  camera=new T.PerspectiveCamera(44,1,.075,2700)
  district:District
  mode:Mode='aerial'
  orbit=reset()
  pose:WalkPose=startPose(routes[0])
  route?:Route
  viewpoint?:Viewpoint
  detail?:Detail
  regional=false
  regionScale=1
  progress=0
  autoplay=false
  keys=new Set<string>()
  stick:XY=[0,0]
  width=1;height=1
  hardwareName=''
  software=false
  frame=0
  loaded=false
  resizeObserver?:ResizeObserver
  screenListener=(info:FrameInfo)=>{}
  selectListener=(block?:Building)=>{}
  itemListener=(item:StreetItem)=>false
  stateListener=()=>{}
  allowKeys=()=>true
  private fast=false
  private next=0
  private idle=0
  private last=0
  private quick=false
  private budget=new MotionBudget()
  private ptrs=new Map<number,XY>()
  private down?:XY
  private moved=false
  private previousGap=0
  quality:Quality
  constructor(canvas:HTMLCanvasElement,requested?:Quality){
    this.canvas=canvas
    const mobile=innerWidth<720
    this.quality=requested??(mobile?'low':'balanced')
    performance.mark('seoul-renderer-start')
    this.renderer=setupRenderer(canvas,!mobile)
    const gl=this.renderer.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    this.hardwareName=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL 2'
    this.software=/swiftshader|llvmpipe|software/i.test(this.hardwareName)
    performance.mark('seoul-district-start')
    this.district=new District(this.renderer,this.quality,this.software)
    this.orbit=reset(mobile)
  }
  async start(){
    await this.district.init()
    this.width=this.canvas.clientWidth;this.height=this.canvas.clientHeight
    this.loaded=true
    this.resizeObserver=new ResizeObserver(()=>{
      if(this.width!==this.canvas.clientWidth||this.height!==this.canvas.clientHeight)this.invalidate(false)
    })
    this.resizeObserver.observe(this.canvas)
    this.register()
    this.draw(false)
  }
  get heading(){return this.mode==='walk'?this.pose.yaw:this.orbit.yaw}
  get dusk(){return this.district.light.dusk}
  get info():FrameInfo {
    const {position:p,rotation:r}=this.camera
    const stats=this.renderer.info.render
    return {x:p.x,z:p.z,y:p.y,yaw:this.heading,pitch:r.x,mode:this.mode,quality:this.quality,
      dusk:this.dusk,moving:this.quick,viewpoint:this.viewpoint?.id,detail:this.detail?.id,calls:stats.calls,triangles:stats.triangles,width:this.canvas.width,height:this.canvas.height,
      regional:this.regional,area:this.district.activeArea||undefined,selected:this.district.selected?.id,route:this.route?.id,progress:this.progress,playing:this.autoplay}
  }
  draw(quick:boolean){
    const {canvas,camera,renderer,mode,pose,orbit}=this
    const w=this.width=Math.max(1,canvas.clientWidth),h=this.height=Math.max(1,canvas.clientHeight)
    // Desktop contexts use edge multisampling. Reduce the working buffer
    // while the camera is active on a software rasterizer.
    const ideal=this.quality==='high'?Math.max(1.5,Math.min(2,devicePixelRatio)):
      this.quality==='low'?(w<720?1.2:.82):Math.max(1,Math.min(1.32,devicePixelRatio))
    const budget=this.quality==='high'?3800000:this.quality==='balanced'?2110000:960000
    const ratio=Math.min(ideal,Math.sqrt(budget/(w*h)))
    const motionBudget=this.budget.pixels(this.quality,mode==='walk')
    const dpr=quick?(this.software?Math.min(.8,motionBudget/Math.max(w,h)):Math.min(this.budget.factor,ratio)):ratio
    this.district.limited=this.budget.factor<.8
    const rw=Math.round(w*dpr),rh=Math.round(h*dpr)
    if(canvas.width!==rw||canvas.height!==rh)renderer.setSize(rw,rh,false)
    camera.aspect=w/h
    camera.fov=mode==='walk'?(w<h?68:57):w<h?57:43
    camera.far=2700
    if(this.regional){
      const {width,height}=region.geometry
      camera.fov=42
      const fit=Math.max((width+210)/camera.aspect,height+250)
      orbit.distance=this.regionScale*(fit*.5/Math.tan(21*Math.PI/180)+210)
      camera.far=Math.max(6750,orbit.distance+3600)
      const radius=orbit.distance*Math.cos(orbit.tilt)
      camera.position.set(orbit.x-Math.sin(orbit.yaw)*radius,orbit.distance*Math.sin(orbit.tilt),orbit.z+Math.cos(orbit.yaw)*radius)
      camera.rotation.set(-orbit.tilt,-orbit.yaw,0,'YXZ')
      camera.near=20
    }else if(this.viewpoint&&mode==='aerial'){
      const {eye,look,fov}=this.viewpoint.geometry
      camera.fov=fov
      camera.position.fromArray(eye)
      camera.rotation.order='YXZ'
      camera.lookAt(look[0],look[1],look[2])
      camera.near=.3
    }else if(mode==='walk'){
      camera.position.set(pose.x,eyeHeight,pose.z)
      camera.rotation.set(pose.pitch,-pose.yaw,0,'YXZ')
      camera.near=.062
    }else{
      // Keep the close orbit above the roof stairwells, preserving its look-at point.
      const tilt=orbit.lens?orbit.tilt:Math.max(orbit.tilt,Math.asin(11.2/orbit.distance))
      const radius=orbit.distance*Math.cos(tilt)
      camera.position.set(orbit.x-Math.sin(orbit.yaw)*radius,(orbit.eyeTarget??7)+orbit.distance*Math.sin(tilt),orbit.z+Math.cos(orbit.yaw)*radius)
      camera.rotation.set(-tilt,-orbit.yaw,0,'YXZ')
      camera.near=.65
      if(orbit.lens){
        // Continue a photograph-inspired orbit without jumping to a new
        // lens. Raise it smoothly when it approaches the top of a slab.
        camera.fov=orbit.lens
        camera.near=.3
        const p=camera.position
        if(p.y<18.2){
          let nearest=12
          for(const b of blocks)nearest=Math.min(nearest,distanceTo(b.geometry,p.x,p.z))
          // An authored roof study starts less than one metre above its
          // subject. Enter the free-orbit clearance band continuously.
          const eye=orbit.sourceEye
          const lift=eye?Math.min(18.2,Math.max(17.5,eye[1])+.4*((p.x-eye[0])**2+(p.z-eye[2])**2)):18.2
          const edge=clamp((1.25-nearest)/.9,0,1)
          p.y=Math.max(eyeHeight,p.y+Math.max(0,lift-p.y)*edge*edge*(3-2*edge))
          camera.lookAt(orbit.x,orbit.eyeTarget??7,orbit.z)
        }
      }
    }
    camera.updateProjectionMatrix()
    this.quick=quick
    this.district.draw(camera,quick,mode==='walk',this.regional,this.detail??this.viewpoint)
    this.frame++
    this.screenListener(this.info)
  }
  /** Render the live district once per GIS view change. The walking camera and
   * orbit stay untouched. A flat ground point (x,z) projects to (x,z*sin(tilt)). */
  surveyPlate(target:HTMLCanvasElement,width:number,height:number,center:XY,tilt:number){
    const [x,y]=center
    const c=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,1,2200)
    c.position.set(x,465*Math.sin(tilt),y/Math.sin(tilt)+465*Math.cos(tilt))
    c.rotation.x=-tilt
    const ctx=target.getContext('2d')
    if(!ctx||this.renderer.getContext().isContextLost())throw Error('3D 표시 불가')
    const {width:w,height:h}=this.canvas
    try{
      this.renderer.setSize(target.width,target.height,false)
      this.district.draw(c,false,false)
      ctx.drawImage(this.canvas,0,0)
    }finally{
      this.renderer.setSize(w,h,false)
      this.invalidate()
    }
  }
  project(x:number,y:number,z:number){
    const v=new T.Vector3(x,y,z).project(this.camera)
    return {x:(v.x+1)*.5*this.width,y:(1-v.y)*.5*this.height,visible:v.z>-1&&v.z<1}
  }
  invalidate(quick=false){
    if(!this.loaded)return
    if(quick){
      this.quick=true
      window.clearTimeout(this.idle)
      this.idle=window.setTimeout(()=>{this.quick=false;this.invalidate()},195)
    }else if(!this.active)this.quick=false
    if(!this.next)this.next=requestAnimationFrame(this.tick)
  }
  private get active(){return this.keys.size>0||this.stick.some(v=>v!==0)||this.autoplay}
  private tick=(time:number)=>{
    this.next=0
    if(!this.loaded)return
    const dt=clamp(this.last?(time-this.last)/1000:1/60,.004,.17)
    this.last=time
    if(this.active){
      this.advance(dt)
      this.invalidate(true)
    }else this.last=0
    this.budget.sample(time,this.quick,this.software)
    this.draw(this.quick)
  }
  private get minimumTilt(){
    const o=this.orbit
    if(this.regional)return .79
    if(!o.lens)return .145
    return Math.asin(clamp((eyeHeight-(o.eyeTarget??7))/o.distance,-.86,.86))
  }
  private advance(dt:number){
    const k=(key:string)=>Number(this.keys.has(key))
    const dx=k('KeyD')-k('KeyA')+this.stick[0]
    const dy=k('KeyW')-k('KeyS')+this.stick[1]
    const dr=k('ArrowRight')-k('ArrowLeft')
    const dv=k('ArrowUp')-k('ArrowDown')
    if(this.mode==='aerial'){
      this.viewpoint=undefined
      this.orbit.yaw+=dr*dt
      this.orbit.tilt=clamp(this.orbit.tilt+dv*dt,this.minimumTilt,1.545)
      if(dx||dy)this.pan(-dx*dt*380,dy*dt*380)
      return
    }
    if(this.autoplay&&this.route){
      const len=lengthOf(this.route.geometry.path)
      this.progress=Math.min(1,this.progress+dt*(this.route.speed??2.4)/len)
      const next=along(this.route,this.progress*len)
      this.district.landscape.collision.step(this.pose,next.x-this.pose.x,next.z-this.pose.z)
      this.pose.pitch=next.pitch;this.pose.yaw=next.yaw
      if(this.progress>=1){this.autoplay=false;this.stateListener()}
      return
    }
    const p=this.pose
    p.yaw+=dr*dt*1.26;p.pitch=clamp(p.pitch+dv*dt,-1.3,1.35)
    if(dx||dy){
      const speed=dt*(this.fast?4.6:2.12)/Math.max(1,Math.hypot(dx,dy))
      this.district.landscape.collision.step(p,speed*(Math.cos(p.yaw)*dx+Math.sin(p.yaw)*dy),speed*(Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dy))
    }
  }
  stop(){
    this.keys.clear();this.stick=[0,0];this.fast=false;this.autoplay=false
  }
  manual(){
    if(this.autoplay||this.route||(this.mode==='walk'&&this.viewpoint)){
      this.viewpoint=undefined
      this.autoplay=false;this.progress=0;this.route=undefined;this.stateListener()
    }
  }
  startWalk(route?:Route,block?:Building){
    if(this.regional)this.overview()
    this.stop();this.mode='walk';this.viewpoint=this.detail=undefined
    this.route=route
    this.progress=0
    this.pose=block?this.district.landscape.collision.near(block):startPose(route??routes[0])
    if(route?.id==='center'&&this.width<this.height)this.pose.yaw+=.135
    this.district.select(undefined)
    this.canvas.focus({preventScroll:true})
    this.invalidate(this.software)
    this.stateListener()
  }
  lowerCamera(view:PhotoView){
    const p=groundPose(view)
    if(!p||this.district.landscape.collision.blocked(p.x,p.z))return false
    this.startWalk()
    this.viewpoint=view
    this.pose=p
    this.stateListener()
    return true
  }
  tour(toggle:boolean){
    if(!this.route)return
    if(toggle&&this.progress>=1){this.progress=0;this.pose=startPose(this.route)}
    this.autoplay=toggle
    this.invalidate(toggle);this.stateListener()
  }
  aerial(home=false){
    this.stop()
    this.mode='aerial'
    this.detail=undefined
    if(this.regional&&!home)this.orbit=reset(this.width<720)
    this.regional=false
    this.district.activeArea=''
    this.viewpoint=undefined
    this.route=undefined
    this.progress=0
    if(home){this.orbit=reset(this.canvas.clientWidth<720);this.district.select(undefined)}
    this.invalidate();this.stateListener()
  }
  clearDetail(){
    if(!this.detail)return
    if(this.viewpoint===this.detail)this.viewpoint=undefined
    this.detail=undefined
    this.invalidate()
  }
  compare(view:Viewpoint){
    this.aerial()
    this.viewpoint=view
    if('photo' in view)this.detail=view
    const {eye:[x,y,z],look:[u,v,w],fov}=view.geometry
    const range=Math.hypot(x-u,y-v,z-w)
    this.orbit={x:u,z:w,yaw:Math.atan2(u-x,z-w),tilt:Math.asin((y-v)/range),distance:range,lens:fov,eyeTarget:v,sourceEye:[x,y,z]}
    this.district.select()
    this.invalidate()
    this.stateListener()
  }
  rememberPlace(){
    return {mode:this.mode,orbit:{...this.orbit},pose:{...this.pose},
      route:this.route,progress:this.progress}
  }
  returnToPlace(place:ReturnType<Museum['rememberPlace']>,b:Building){
    this.aerial()
    this.mode=place.mode
    this.orbit={...place.orbit}
    this.pose={...place.pose}
    this.route=place.route
    this.progress=place.progress
    this.district.select(b)
    this.invalidate()
    this.stateListener()
  }
  focus(b:Building){
    this.aerial()
    this.orbit={x:b.geometry.x,z:b.geometry.z,distance:Math.max(64,b.geometry.width*1.92),yaw:.37,tilt:.53}
    this.district.select(b)
    this.invalidate()
  }
  showRegion(id=''){
    if(!this.regional){
      this.aerial()
      this.regional=true
      this.regionScale=1
      this.orbit={x:region.geometry.origin[0],z:region.geometry.origin[1],distance:2350,tilt:1.19,yaw:0}
      this.district.select()
    }
    this.district.activeArea=id
    this.invalidate();this.stateListener()
  }
  overview(){
    this.aerial()
    this.orbit={x:0,z:-15,distance:this.width<this.height?1230:760,yaw:0,tilt:1.44}
    this.invalidate()
  }
  zoom(amount:number){
    if(this.mode==='walk')return
    this.viewpoint=undefined
    if(this.regional)this.regionScale=clamp(this.regionScale*amount,.58,1.21)
    else this.orbit.distance=clamp(this.orbit.distance*amount,this.orbit.lens?3.5:41,1310)
    this.invalidate(true)
  }
  private pan(dx:number,dy:number){
    this.viewpoint=undefined
    const factor=this.orbit.distance/this.height*.71,yaw=this.orbit.yaw
    this.orbit.x=clamp(this.orbit.x+(-dx*Math.cos(yaw)+dy*Math.sin(yaw))*factor,this.regional?-914:-285,this.regional?520:270)
    this.orbit.z=clamp(this.orbit.z+(-dx*Math.sin(yaw)-dy*Math.cos(yaw))*factor,this.regional?-887:-295,275)
  }
  setQuality(q:Quality){
    if(this.quality===q)return
    this.quality=q
    this.budget.reset()
    this.district.setQuality(q)
    this.invalidate();this.stateListener()
  }
  setDusk(dusk:boolean){
    this.district.setDusk(dusk);this.invalidate();this.stateListener()
  }
  private rotate(dx:number,dy:number){
    if(this.mode==='walk'){
      this.manual()
      this.pose.yaw+=dx*.00365;this.pose.pitch=clamp(this.pose.pitch-dy*.00365,-1.28,1.35)
    }else{
      this.viewpoint=undefined
      this.orbit.yaw-=dx*.005
      this.orbit.tilt=clamp(this.orbit.tilt+dy*.0037,this.minimumTilt,1.55)
    }
  }
  private register(){
    const {canvas}=this
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      const scale=e.deltaMode===1?17:1
      this.zoom(Math.exp(clamp(e.deltaY*scale*.00115,-.5,.5)))
    },{passive:false})
    let maySelect=false
    canvas.addEventListener('pointerdown',e=>{
      maySelect=false
      canvas.focus({preventScroll:true})
      canvas.setPointerCapture(e.pointerId)
      this.ptrs.set(e.pointerId,[e.clientX,e.clientY]);this.down=[e.clientX,e.clientY]
      this.previousGap=0;this.moved=this.ptrs.size>1||e.button!==0
      if(this.mode==='walk'&&this.autoplay){this.autoplay=false;this.stateListener()}
    })
    canvas.addEventListener('pointermove',e=>{
      const old=this.ptrs.get(e.pointerId)
      if(!old)return
      this.ptrs.set(e.pointerId,[e.clientX,e.clientY])
      const dx=e.clientX-old[0],dy=e.clientY-old[1]
      if(!this.moved&&this.down&&Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])<4)return
      this.moved=true
      if(this.ptrs.size>=2&&this.mode==='aerial'){
        const [a,b]=[...this.ptrs.values()]
        const gap=Math.hypot(a[0]-b[0],a[1]-b[1])
        if(this.previousGap&&gap)this.zoom(this.previousGap/gap)
        this.previousGap=gap;this.pan(dx*.5,dy*.5)
      }else if(this.mode==='aerial'&&(e.buttons===2||e.shiftKey))this.pan(dx,dy)
      else this.rotate(dx,dy)
      this.invalidate(true)
    })
    // Opening a dialog on pointerup lets the follow-up touch click activate
    // a newly inserted button underneath the finger. Commit the pick on click.
    canvas.addEventListener('click',e=>{
      if(!maySelect||e.button!==0)return
      maySelect=false
      const rect=canvas.getBoundingClientRect()
      const u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height
      const item=this.mode==='walk'&&this.district.streetItemAt(this.camera,u,v)
      if(!item||!this.itemListener(item))this.selectListener(this.district.pick(this.camera,u,v))
    })
    const release=(e:PointerEvent)=>{
      maySelect=e.type==='pointerup'&&!this.moved&&this.ptrs.has(e.pointerId)
      this.ptrs.delete(e.pointerId)
      if(!this.ptrs.size)this.down=undefined
    }
    canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release)
    canvas.addEventListener('lostpointercapture',e=>this.ptrs.delete(e.pointerId))
    window.addEventListener('keydown',e=>{
      if(e.defaultPrevented||!this.allowKeys()||e.repeat||e.altKey||e.metaKey||e.ctrlKey||(e.target instanceof Element&&e.target.matches('input,textarea,select,[contenteditable]')))return
      if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowRight','ArrowDown','ArrowLeft','ShiftLeft','ShiftRight'].includes(e.code))return
      if(document.querySelector('dialog[open]'))return
      this.fast=e.shiftKey
      if(e.code.startsWith('Shift'))return
      e.preventDefault()
      this.manual()
      this.keys.add(e.code)
      this.invalidate(true)
    })
    window.addEventListener('keyup',e=>{this.fast=e.shiftKey;this.keys.delete(e.code)})
    window.addEventListener('blur',()=>{
      this.stop();this.ptrs.clear();this.stateListener()
    })
  }
}
