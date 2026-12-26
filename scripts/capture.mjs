import {launchBrowser,localOnly,base} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const label=process.argv[2]||'final'
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('invalid label')
const folder=label==='final'?'docs/screenshots':label.startsWith('qa')?'docs/iterations/'+label:'.work/'+label
const mode=process.argv[3]||'both'
const quality=process.argv[4]||'auto'
const origin=process.env.LOCAL_PREVIEW==='1'?'http://127.0.0.1:4173':base
mkdirSync(folder,{recursive:true})
const browser=await launchBrowser()
const log={browser:browser.version(),build:origin===base?'dev':'preview',label,quality,stats:{},errors:[]}
try{
for(const mobile of [false,true]){
  if((mobile&&mode==='desktop')||(!mobile&&mode==='mobile'))continue
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
  const p=await browser.newPage({viewport,isMobile:mobile,deviceScaleFactor:1,hasTouch:mobile,serviceWorkers:'block',locale:'ko-KR'})
  const errors=await localOnly(p,origin)
  p.setDefaultTimeout(50000)
  const prefix=mobile?'mobile-':''
  const click=async selector=>await p.locator(selector).first().click()
  const action=k=>click(`[data-action="${k}"]:visible`)
  await p.goto(origin+'/?qa')
  await p.waitForFunction(()=>window.exhibitQA||document.querySelector('#offline:not([hidden])'))
  if(!await p.evaluate(()=>!!window.exhibitQA)){
    await p.screenshot({path:folder+'/'+prefix+'failed.png'})
    throw Error('3D did not initialize')
  }
  async function shot(name){
    await p.waitForFunction(()=>!window.exhibitQA.snapshot().moving)
    await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
    const meta=await p.evaluate(()=>({
      ...window.exhibitQA.snapshot(),gpu:window.exhibitQA.read(),
      markers:[...document.querySelectorAll('.hotspot:not([hidden])')].filter(b=>b.offsetWidth).map(b=>b.dataset.bid),
      dom:document.documentElement.scrollWidth,viewport:[innerWidth,innerHeight],
      panelWidth:document.querySelector('#panel').offsetWidth,
    }))
    await p.screenshot({path:folder+'/'+prefix+name+'.png',animations:'disabled'})
    log.stats[prefix+name]=meta
    console.log(prefix+name,meta.frame,meta.width,meta.height,meta.calls,meta.triangles,meta.first.time,meta.markers)
  }
  if(quality!=='auto'&&['high','balanced','low'].includes(quality)){
    await action('settings');await click('[data-quality="'+quality+'"]');await action('settings')
  }
  await shot('aerial')
  if(!mobile&&['desktop','both'].includes(mode)){
    await action('dusk');await shot('aerial-dusk');await action('day')
  }
  if(mode==='region'){
    await action('map');await action('neighbors');await click('.regional-labels [data-district="district-2"]')
    await shot('area')
    await action('map-fit');await shot('return')
  }else if(!['first','mobile-first'].includes(mode)){
    await action('routes');await shot('routes')
    await click('[data-route="lane"]');await shot('walk')
    if(mode!=='brief'){
      await action('routes');await click('[data-route="center"]');await shot('mall')
      if(!mobile){
        await action('routes');await click('[data-route="shops"]');await shot('shops')
        await action('dusk');await shot('dusk');await action('day')
      }
    }
    if(mode!=='brief'){
      await action('routes');await click('.course-menu [data-route="garden"]')
      await action('play')
      await p.waitForFunction(()=>window.exhibitQA.snapshot().progress>=1)
      await shot('garden')
      await action('free');await shot('bench')
    }
    await action('home')
    await action('map');await shot('plan')
    await action('neighbors')
    await click('.regional-labels [data-district="district-2"]');await shot('area')
    await action('map-fit')
    await action('time');await click('[data-era="1"]');await shot('photo')
    await click('[data-viewpoint="look-alley"]');await shot('compare')
    if(!mobile){
      await click('[data-era="3"]');await shot('today')
      await action('archive');await shot('archive')
      await action('close');await action('home')
      await p.locator('.hotspot[data-bid="mall"]').click()
      await shot('record')
    }
  }
  log.errors.push(...errors)
  await p.close()
}
}finally{
  writeFileSync(folder+'/captures.json',JSON.stringify(log,null,2)+'\n')
  await browser.close()
}
if(log.errors.length)process.exitCode=1

