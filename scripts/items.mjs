import {launchBrowser,localOnly,base} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const label=process.argv[2]||'objects'
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('invalid label')
const dir=label==='final'?'docs/screenshots/objects':'.work/'+label
mkdirSync(dir,{recursive:true})
const origin=process.argv.includes('preview')?'http://127.0.0.1:4173':base
const b=await launchBrowser()
try{
  for(const [width,height,prefix] of [[1440,900,''],[390,844,'mobile-'],[640,360,'wide-']]){
    const mobile=width<880
    if(process.argv.includes('mobile')&&!mobile)continue
    const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,locale:'ko-KR',isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'})
    const errors=await localOnly(p,origin)
    p.setDefaultTimeout(70000)
    const click=s=>p.locator(s).first().click(),act=k=>click(`[data-action="${k}"]:visible`)
    const settle=async()=>{
      await p.waitForFunction(()=>!window.exhibitQA.snapshot().moving)
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    }
    const save=name=>p.screenshot({path:dir+'/'+prefix+name+'.png',animations:'disabled'})
    const tap=async pt=>{
      const v=await p.evaluate(pt=>{
        const r=document.querySelector('#city').getBoundingClientRect()
        const {x,y,visible}=window.exhibitQA.projection(...pt)
        return {x:r.x+x,y:r.y+y,visible}
      },pt)
      console.log('project',pt,v)
      assert(v.visible)
      if(mobile)await p.touchscreen.tap(v.x,v.y)
      else await p.mouse.click(v.x,v.y)
    }
    const labels=async()=>{
      const hits=await p.evaluate(()=>{
        const target=document.querySelector('#close-items')
        const box=target.getBoundingClientRect()
        const overlaps=[...document.querySelectorAll('.joystick,.dock,.corner,.tour,.miniature')].filter(e=>{
          const r=e.getBoundingClientRect()
          return r.width*r.height>0&&r.x<box.right&&r.right>box.x&&r.y<box.bottom&&r.bottom>box.y
        }).map(e=>e.className)
        return {visible:!target.hidden,buttons:[...target.children].map(e=>e.innerText),overlaps}
      })
      console.log(width,hits)
      assert(hits.visible)
      assert.deepEqual(hits.overlaps,[])
    }
    const check=async text=>{
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      if(!await p.locator('#modal[open] .object-note').isVisible()){
        await save('diagnose')
        console.error(await p.evaluate(()=>({events:window.eventLog,title:document.querySelector('#modal-title').textContent,open:document.querySelector('#modal').open})))
      }
      const title=await p.locator('#modal-title').innerText()
      assert(title.includes(text),title)
      assert(await p.locator('#modal[open] .object-note').isVisible())
      assert.equal(await p.locator('#modal .badge.illustrative').count(),1)
    }
    await p.goto(origin+'/?qa')
    await p.waitForFunction(()=>window.exhibitQA)
    await p.evaluate(()=>{
      window.eventLog=[]
      for(const type of ['pointerdown','pointerup','click','close','cancel'])document.addEventListener(type,event=>{
        window.eventLog.push([event.type,event.target.id||event.target.className?.toString(),event.target.closest?.('button')?.dataset.action,document.querySelector('#modal').open])
      },true)
    })
    await act('routes');await click('.course-menu [data-route=shops]')
    await settle();await save('stock');await labels()
    await tap([-150.74,1,-11.561]);await check('가마니');await save('rice')
    await act('dialog-close')
    await tap([-144.74,.93,-11.405]);await check('열아홉')
    assert.equal(await p.locator('#modal [data-hole]').count(),19)
    await save('coal')
    await act('dialog-close')
    if(!mobile){
      await p.keyboard.press('e')
      assert(await p.locator('#modal[open] .object-note').isVisible())
      await p.keyboard.press('Escape')
    }
    if(width!==640){
      await act('routes');await click('.course-menu [data-route=garden]')
      await act('play');await p.waitForFunction(()=>window.exhibitQA.snapshot().progress>=1)
      await settle();await act('free');await settle()
      await save('garden');await labels()
      await tap([-225.1,.46,-221.66]);await check('자리');await save('bench')
      await act('dialog-close')
      await click('[data-item^=prop-flowers]');await check('피었을까');await save('flower')
      await act('dialog-close')
    }
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await b.close()}
