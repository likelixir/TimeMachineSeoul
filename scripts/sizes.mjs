import {launchBrowser,base,localOnly} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const origin=process.argv.includes('preview')?'http://127.0.0.1:4173':base
const label=process.argv[2]||'widths'
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('invalid label')
const out='.work/'+label
mkdirSync(out,{recursive:true})
const b=await launchBrowser()
const results=[]
const small=process.argv.includes('small')
const widths=small ? [
  [[320,568],[320,480],[480,320],[540,360],[568,320],[590,360],[600,320]], []
] : [
  [[320,568],[360,640],[390,844],[412,915],[568,320],[640,360],[844,390],[320,480],[480,320],[540,360],[600,320],[768,1024]],
  [[761,530],[896,600],[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080]]
]
try{
 for(const mobile of [true,false]){
  const sizes=widths[mobile?0:1]
  if(!sizes.length)continue
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block',locale:'ko-KR'})
  const errors=await localOnly(p,origin)
  p.setDefaultTimeout(80000)
  await p.goto(origin+'/?qa')
  await p.waitForFunction(()=>window.exhibitQA)
  const click=s=>p.locator(s).first().click()
  const act=k=>click(`[data-action="${k}"]:visible`)
  async function review(stage,[width,height]){
    await p.setViewportSize({width,height})
    await p.waitForFunction(()=>!window.exhibitQA.snapshot().moving)
    const state=await p.evaluate(async()=>{
      await document.fonts.ready
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      const warnings=[]
      const rect=e=>e.getBoundingClientRect()
      const visible=e=>!!e.offsetWidth&&!!e.offsetHeight&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0'
      const elements=[...document.querySelectorAll('.brand,.navigation,.utilities,.intro>*,.compact-location,.daylight,.miniature,.joystick,.tour,.dock,.corner,#close-items,.hotspot,#keys,#guide-caption')].filter(visible)
      const desc=e=>e.id||e.classList[0]||e.tagName
      for(const [i,e] of elements.entries()){
        const a=rect(e)
        if(a.left<-.5||a.right>innerWidth+.5||a.top<-.5||a.bottom>innerHeight+.5)warnings.push(desc(e)+' outside')
        for(const z of elements.slice(i+1)){
          const r=rect(z)
          const overlapW=Math.min(a.right,r.right)-Math.max(a.left,r.left)
          const overlapH=Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)
          if(overlapW>1&&overlapH>1)warnings.push(desc(e)+' vs '+desc(z)+' ('+Math.round(overlapW)+'x'+Math.round(overlapH)+')')
        }
      }
      const panel=document.querySelector('#panel-body')
      if(document.documentElement.scrollWidth>innerWidth)warnings.push('document overflow')
      if(panel.scrollWidth-panel.clientWidth>3)warnings.push('panel overflow '+(panel.scrollWidth-panel.clientWidth))
      for(const e of document.querySelectorAll('button,.finding,.data-table,figcaption')){
        if(visible(e)&&e.scrollWidth>e.clientWidth+3)warnings.push('overflows '+(e.dataset.action||e.textContent.trim().slice(0,20))+' by '+(e.scrollWidth-e.clientWidth))
      }
      const box=rect(document.querySelector('#city'))
      const gpu=window.exhibitQA.read()
      if(box.width<180||box.height<90||gpu.error)warnings.push('canvas')
      return {warnings,canvas:[box.width,box.height],m:window.exhibitQA.snapshot().mode}
    })
    console.log(stage,width,height,state.warnings)
    results.push({stage,width,height,...state})
    const filename=out+'/'+stage+'-'+width+'x'+height
    await p.screenshot({path:filename+'.jpg',type:'jpeg',quality:87,animations:'disabled'})
  }
  for(const size of sizes)await review('home',size)
  await act('routes')
  await click('.course-menu [data-route=shops]')
  for(const size of (mobile?sizes:sizes.slice(0,3)))await review('shops',size)
  await act('home');await act('time');await click('[data-era="1"]')
  await click('[data-stand]')
  for(const size of (mobile?sizes:sizes.slice(0,3)))await review('photo',size)
  await act('close')
  await act('map')
  await p.locator('#place-list').selectOption('row-G')
  await p.locator('#footprint summary').click()
  for(const size of (mobile?sizes:sizes.slice(0,2))){
    await p.locator('#footprint').evaluate(e=>e.scrollIntoView({block:'center'}))
    await review('plan',size)
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{
  writeFileSync(out+'/sizes.json',JSON.stringify({browser:b.version(),origin,results},null,2)+'\n')
  await b.close()
}
if(results.some(s=>s.warnings.length))process.exitCode=1
