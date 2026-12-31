// Optional background for the portable viewer. Capture only our procedural model.
import {launchBrowser,localOnly} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
const address=new URL(process.argv[2]||'http://127.0.0.1:4173/')
if(!['127.0.0.1','localhost'].includes(address.hostname))throw Error('로컬 실행본만 지원합니다.')
const b=await launchBrowser()
try{
  const p=await b.newPage({viewport:{width:1440,height:900}})
  const errors=await localOnly(p,address.origin)
  await p.goto(address.href+'?qa')
  await p.waitForFunction(()=>window.exhibitQA?.snapshot().software===true,null,{timeout:60000})
  await p.click('nav [data-action=map]')
  await p.click('#panel [data-action=site]')
  await p.click('#site [data-do=plate]')
  await p.locator('.s-plate').waitFor({state:'visible'})
  const {box,raster}=await p.evaluate(()=>({
    box:document.querySelector('.s-chart').getAttribute('viewBox').split(' ').map(Number),
    raster:document.querySelector('.s-plate').toDataURL('image/jpeg',.95).split(',')[1]
  }))
  if(!raster||errors.length)throw Error('조감도 캡처 실패 '+errors)
  await mkdir('docs/site',{recursive:true})
  await writeFile('docs/site/plate.jpg',Buffer.from(raster,'base64'))
  await writeFile('docs/site/plate.json',JSON.stringify({box,tilt:0.88})+'\n')
  console.log('Plate coordinates',box)
}finally{await b.close()}
