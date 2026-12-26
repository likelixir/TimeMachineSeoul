/** Isolated WebGL timings for designing the software-renderer quality thresholds.
 * Read back one pixel at the end of each batch. These are rendering times,
 * not display fps. Run performance.mjs for the interaction experience. */
import {launchBrowser,localOnly,base} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const id=process.argv[2]||'trace'
if(!/^[a-z0-9_-]+$/.test(id))throw Error('invalid label')
const browser=await launchBrowser()
const dir='.work/'+id
mkdirSync(dir,{recursive:true})
try{
  const p=await browser.newPage({viewport:{width:1440,height:824},deviceScaleFactor:1,serviceWorkers:'block'})
  const errors=await localOnly(p)
  if(process.argv.includes('single')){
    await p.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(id,options){
        return get.call(this,id,id==='webgl2'?{...options,antialias:false}:options)
      }
    })
  }
  await p.goto(base+'/scripts/views.html?q=balanced')
  await p.waitForFunction(()=>window.survey,undefined,{timeout:50000})
  const stats={}
  for(const label of ['aerial','walk']){
    await p.evaluate(l=>{
      const s=window.survey
      if(l==='walk')s.street(0,true)
      else s.view.draw(true)
    },label)
    await p.screenshot({path:dir+'/'+label+'.png'})
    stats[label]=await p.evaluate(()=>{
      const {view:v}=window.survey
      const d=v.district,gl=v.renderer.getContext()
      const pixel=new Uint8Array(4)
      function sync(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
      function batch(w,count){
        v.renderer.setSize(w,Math.round(w*824/1440),false)
        d.draw(v.camera,true,v.mode==='walk');sync()
        let t=performance.now()
        for(let i=0;i<count;i++)d.draw(v.camera,true,v.mode==='walk')
        sync()
        return {ms:+((performance.now()-t)/count).toFixed(2),triangles:v.info.triangles,calls:v.info.calls}
      }
      const times={samples:gl.getParameter(gl.SAMPLES)}
      for(const w of [360,480,576,720])times['w'+w]=batch(w,10)
      const except={houses:d.housing.group,trees:d.veg.group,streets:d.field.mesh,sky:d.light.sky}
      for(const [k,mesh] of Object.entries(except)){
        mesh.visible=false
        times['no'+k]=batch(480,7)
        mesh.visible=true
      }
      const all=d.scene.visible
      d.scene.visible=false
      times.blank=batch(480,8)
      d.scene.visible=all
      return times
    })
    console.log(label,JSON.stringify(stats[label]))
  }
  writeFileSync(dir+'/stats.json',JSON.stringify({browser:browser.version(),stats,errors},null,2)+'\n')
  if(errors.length)process.exitCode=1
}finally{await browser.close()}
