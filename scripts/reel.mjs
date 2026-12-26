/** Offline camera study. Every frame is a new, full-detail Three.js draw.
 * No historical images, interpolation of stills, or audio. The performance tests
 * in performance.mjs are independent of this fixed-timestep presentation. */
import {launchBrowser,localOnly,base} from './browser.mjs'
import {writeFileSync,mkdirSync,existsSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const mode=process.argv[2]||'sample'
assert(['sample','render','encode'].includes(mode))
const width=Number(process.argv[3]||1280),height=width*9/16
assert([960,1024,1152,1280].includes(width))
const fps=Number(process.argv[4]||24)
assert([18,20,24,25,30].includes(fps))
const shots=[
  {id:'aerial',seconds:4,title:'잠실주공 3단지',note:'1976년 완공 전의 계획도입니다. 주거동 71개를 일곱 묶음으로 표현했습니다.'},
  {id:'lane',seconds:5,title:'주거동 사이',note:'눈높이 1.6m에서 본 골목입니다. 후대 사진을 참고했고 창과 난간의 치수는 추정했습니다.'},
  {id:'center',seconds:4,title:'종합상가 앞길',note:'단지 가운데 별동으로 계획한 상가입니다. 층수와 간판, 점포의 모습은 연출했습니다.'},
  {id:'shops',seconds:5,title:'쌀점과 연탄점',note:'1975년 11월에 개점허가를 요청한 기록이 있습니다. 가게와 물건의 위치는 예시입니다.'},
  {id:'garden',seconds:4,title:'꽃밭과 벤치',note:'조경에 관한 회고에서 소재를 얻었습니다. 꽃의 종류와 벤치의 자리는 연출입니다.'},
  {id:'dusk',seconds:4,title:'해질녘의 골목',note:'조명과 주변 풍경은 연출입니다. 실제 동 번호와 세대 내부 평면은 아직 확인하지 못했습니다.'}
]
const sample=mode==='sample'
const frames=shots.reduce((v,s)=>v+s.seconds*fps,0)
const dir='.work/reel-'+width+'-'+fps+(sample?'-sample':'')
const file=n=>dir+'/'+String(n).padStart(5,'0')+'.png'
const stats=n=>dir+'/'+String(n).padStart(5,'0')+'.json'
mkdirSync(dir,{recursive:true})
if(mode!=='encode'){
 const browser=await launchBrowser()
 const page=await browser.newPage({viewport:{width,height},locale:'ko-KR',deviceScaleFactor:1,serviceWorkers:'block'})
 const errors=await localOnly(page)
 const start=Date.now()
 try{
   page.setDefaultTimeout(90000)
   await page.goto(base+'/scripts/views.html?q=balanced')
   await page.waitForFunction(()=>window.survey)
   await page.evaluate(async()=>{
     const {along,lengthOf}=await import('/src/scene/movement.ts')
     const {routes}=await import('/src/records.ts')
     const output=document.createElement('canvas')
     const m=window.survey.view
     const city=m.canvas
     const w=output.width=city.width,h=output.height=city.height
     const pen=output.getContext('2d',{alpha:false})
     for(const [name,slug,weight] of [['Ui','text','400'],['Ui','bold','700'],['Title','serif','700']]){
       const f=new FontFace(name,'url(/fonts/'+slug+'.woff)',{weight})
       document.fonts.add(await f.load())
     }
     await document.fonts.ready
     window.makeShot=({scene,i,shot,t})=>{
       const before=performance.now()
       const dusk=shot.id==='dusk'
       if(m.dusk!==dusk)m.district.setDusk(dusk)
       const pi=Math.PI
       if(shot.id==='aerial'){
         m.mode='aerial'
         m.orbit={x:-61+4*t,z:-85-4*t,yaw:.58+.14*t,tilt:.36-.06*t,distance:225-30*t}
       }else{
         m.mode='walk'
         const route=routes.find(r=>r.id===(dusk?'lane':shot.id))
         const d=({lane:6.8*t,center:1+5.4*t,shops:2.4+6*t,garden:lengthOf(route.geometry.path)-4.5+4.5*t,dusk:6+5.1*t})[shot.id]
         const pose=along(route,d)
         if(shot.id==='lane'){pose.yaw=1.215+.115*t;pose.pitch=.186-.04*t}
         if(shot.id==='center'){pose.yaw=.88-.27*t;pose.pitch=.155}
         if(shot.id==='shops'){pose.yaw=.72-.41*t;pose.pitch=.063-.04*t}
         if(shot.id==='garden'){pose.yaw=.984-.239*t;pose.pitch=-.185-.04*t}
         if(dusk){pose.yaw=1.37-.23*t;pose.pitch=.15+.068*t}
         if(m.district.landscape.collision.blocked(pose.x,pose.z))throw Error('camera blocked at '+shot.id+' '+t)
         m.pose=pose
       }
       m.draw(false)
       const gl=m.renderer.getContext()
       if(gl.getError())throw Error('WebGL error')
       if(city.width!==w||city.height!==h)throw Error('back buffer changed')
       pen.drawImage(city,0,0)
       pen.save()
       pen.scale(w/1280,h/720)
       const fade=pen.createLinearGradient(0,474,0,720)
       fade.addColorStop(0,'rgba(8,20,18,0)')
       fade.addColorStop(1,'rgba(8,20,18,.86)')
       pen.fillStyle=fade;pen.fillRect(0,474,1280,246)
       pen.fillStyle='#fcfaf0ee';pen.beginPath();pen.roundRect(44,36,361,43,8);pen.fill()
       pen.fillStyle='#27342d';pen.font='bold 20px Georgia,"Liberation Serif",serif'
       pen.fillText('TimeMachine',59,64)
       const s=pen.measureText('TimeMachine').width
       pen.fillStyle='#b34622';pen.fillText('Seoul',59+s,64)
       pen.fillStyle='#c7c7b9';pen.fillRect(236,49,1,17)
       pen.fillStyle='#27342d';pen.font='700 15px Ui,"Noto Sans CJK KR",sans-serif'
       pen.fillText('1975년 계획도 속을 걷기',248,63,144)
       pen.fillStyle='#ffdfba';pen.font='700 16px Ui,"Noto Sans CJK KR",sans-serif'
       pen.fillText('0'+(scene+1)+'    /    06',46,574)
       pen.fillStyle='#fffef9';pen.font='700 39px Title,"Noto Serif CJK KR",serif'
       pen.fillText(shot.title,44,625)
       pen.font='400 20px Ui,"Noto Sans CJK KR",sans-serif'
       pen.fillText(shot.note,46,666,1170)
       pen.restore()
       const image=output.toDataURL('image/png').split(',')[1]
       const {x,y,z,yaw,pitch,calls,triangles}=m.info
       return {image,meta:{i,id:shot.id,t,x,y,z,yaw,pitch,calls,triangles,ms:performance.now()-before}}
     }
   })
   let cursor=0,count=0
   for(const [scene,shot] of shots.entries()){
     const n=shot.seconds*fps
     const ticks=sample?[0,Math.floor(n/2),n-1]:Array.from({length:n},(_,i)=>i)
     for(const j of ticks){
       const i=cursor+j
       if(!sample&&existsSync(file(i))&&existsSync(stats(i)))continue
       const state=await page.evaluate(o=>window.makeShot(o),{scene,i,shot,t:j/(n-1)})
       const frame=Buffer.from(state.image,'base64')
       assert.equal(frame.readUInt32BE(16),width)
       assert.equal(frame.readUInt32BE(20),height)
       writeFileSync(file(i),frame)
       writeFileSync(stats(i),JSON.stringify(state.meta))
       count++
       if(sample||j===0||i%20===0||j===n-1)console.log(i,shot.id,Math.round(state.meta.ms),Math.round((Date.now()-start)/100)/10,'sec',count,'frames this run')
     }
     cursor+=n
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
if(!sample){
 const path='.work/TimeMachineSeoul-walk.mp4'
 const records=Array.from({length:frames},(_,i)=>JSON.parse(readFileSync(stats(i),'utf8')))
 assert(records.every((s,i)=>s.i===i&&s.calls>0&&s.triangles>1000&&(s.id==='aerial'||s.y===1.6)))
 const result=spawnSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',dir+'/%05d.png','-frames:v',String(frames),'-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vcodec','libx264','-crf','16','-preset','fast','-movflags','+faststart','-threads','3',path],{stdio:'inherit'})
 assert.equal(result.status,0)
 const data=readFileSync(path)
 const report={quality:'balanced',renderer:'WebGL 2 / fixed step',width,height,fps,frames,seconds:frames/fps,
  sha256:createHash('sha256').update(data).digest('hex'),bytes:data.length,shots:shots.map(shot=>{
    const list=records.filter(s=>s.id===shot.id)
    return {...shot,first:list.at(0),last:list.at(-1),totalDrawMs:list.reduce((v,s)=>v+s.ms,0)}
  })}
 writeFileSync('docs/bench/reel.json',JSON.stringify(report,null,2)+'\n')
 console.log(path,report.seconds,'seconds',report.bytes,'bytes')
}
