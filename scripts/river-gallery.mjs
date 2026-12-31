// Pack our own local browser captures only. No fetches, trackers or external fonts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder=new URL('../docs/river/',import.meta.url)
const plates=new URL('plates/',folder)
// Optional refresh from a locally running production build. Capture the map without
// its interactive controls so that a wipe never splices two Korean pin captions.
if(process.argv.includes('--capture')){
  const {launchBrowser,localOnly}=await import('./browser.mjs')
  const {fileURLToPath}=await import('node:url')
  const origin='http://127.0.0.1:4173'
  mkdirSync(plates,{recursive:true})
  const browser=await launchBrowser()
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'ko-KR'})
    const errors=await localOnly(p,origin)
    await p.goto(origin+'/?qa')
    await p.waitForFunction(()=>window.exhibitQA?.snapshot().software,null,{timeout:60000})
    await p.locator('nav [data-action=time]').click()
    await p.locator('[data-action=river]').click()
    const map=p.locator('.r-map[data-ready=true][data-mode="3D"]')
    await map.waitFor()
    const gl=await map.locator('canvas').evaluate(c=>{
      const g=c.getContext('webgl2')
      return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    })
    assert.match(gl,/SwiftShader/)
    const home=await map.getAttribute('data-pose')
    await p.locator('[data-cmd=names]').click()
    const cmd=async id=>p.locator(`[data-cmd="${id}"]`).click()
    const shot=async (id,name,pose=home)=>{
      if(id)await p.locator(`[data-stage="${id}"]`).click()
      await map.waitFor()
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      assert.equal(await map.getAttribute('data-pose'),pose)
      const {width,height}=await map.boundingBox()
      assert.equal(Math.round(width),1034);assert.equal(Math.round(height),732)
      await map.screenshot({type:'jpeg',quality:94,path:fileURLToPath(new URL(name+'.jpg',plates)),
        style:'.r-scene > :not(.r-map) {visibility:hidden !important}'})
      console.log(name,pose)
    }
    await shot('', '1970')
    await shot('before','1971-before')
    await shot('after','1971-after')
    await cmd('locate')
    await p.waitForFunction(home=>document.querySelector('.r-map').dataset.pose!==home,home)
    const close=await map.getAttribute('data-pose')
    await shot('', 'closure',close)
    await shot('before','opening',close)
    await cmd('reset')
    await shot('works','1972')
    await shot('gap','1973')
    await shot('later','1974')
    await cmd('plan')
    await shot('', '1974-plan')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
const page=readFileSync(new URL('index.html',folder),'utf8')
const embedded={}
for(const key of ['1970','1971-before','1971-after','opening','closure','1972','1973','1974','1974-plan']){
  const image=readFileSync(new URL(key+'.jpg',plates))
  assert.equal(image.readUInt16BE(),0xffd8)
  embedded[key]='data:image/jpeg;base64,'+image.toString('base64')
}
assert(page.includes('const embedded={}'))
const html=page.replace('const embedded={}',()=> 'const embedded='+JSON.stringify(embedded))
writeFileSync(process.argv.slice(2).find(v=>v!=='--capture')??new URL('../.work/river.html',import.meta.url),html)
console.log('비교용 화면',Object.keys(embedded).length,'장',Buffer.byteLength(html),'bytes')
