import {launchBrowser,localOnly,base} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const id=process.argv[2]||'current'
const quality=process.argv[3]||'balanced'
if(!/^[a-z0-9_-]+$/.test(id)||!['high','balanced','low'].includes(quality))throw Error('invalid label')
const browser=await launchBrowser()
const dir='.work/'+id
mkdirSync(dir,{recursive:true})
const views={
  north:[-26,-77,.51,.325,383],full:[0,-15,0,1.44,760],
  angle:[-13,-76,-.72,.304,282],close:[-26,-94,-.43,.247,183],
  west:[-50,-103,.94,.283,263],center:[-35,-90,-.56,.43,194],
  high:[-9,-51,.31,.531,387],gate:[-76,-136,-.25,.304,183],
  long:[-27,-85,.61,.244,312,true],
  entry:[-40,-77,.51,.31,217],cross:[-42,-59,.55,.367,180],
  quarter:[-68,-92,.67,.34,166],second:[-32,-86,-.68,.355,172],
  highway:[-67,-86,-.4,.292,230],walkway:[-81,-80,.37,.254,160],
  zen:[-23,-99,.38,.42,257],town:[-40,-73,.68,.48,271]
}
try{
  const p=await browser.newPage({viewport:{width:1440,height:824},deviceScaleFactor:1,serviceWorkers:'block'})
  const errors=await localOnly(p)
  p.on('console',m=>{if(m.type()==='warning'&&!m.text().includes('ReadPixels')) console.log('WARN',m.text().slice(0,160))})
  await p.goto(base+'/scripts/views.html?q='+quality)
  await p.waitForFunction(()=>window.survey,undefined,{timeout:50000})
  const stats=await p.evaluate(()=>({base:window.survey.initial}))
  console.log({...stats.base,breakdown:undefined})
  await p.screenshot({path:dir+'/base.png'})
  const poses={bench:[-228.4,-218.5,.745,-.225],flower:[-235,-220.14,.72,-.46],seat:[-225,-219,.01,-.25],mallgarden:[-59,-80.3,.56,-.18],grove:[32,-181,.54,-.17],gatebed:[-71.8,-265.5,-2.35,-.135]}
  for(const label of process.argv.slice(4)){
    const moving=label.startsWith('move')
    const number=Number(moving?label.slice(4):label)
    const view=views[label]
    if(!poses[label]&&!view&&(!Number.isInteger(number)||number<0||number>5))throw Error('invalid preset')
    stats[label]=await p.evaluate(({view,number,moving,pose})=>{
      const start=performance.now()
      if(pose){
        const [x,z,yaw,pitch]=pose
        const exhibit=window.survey.view
        exhibit.mode='walk'
        exhibit.pose={x,z,yaw,pitch}
        exhibit.draw(false)
        return {...window.survey.snap('garden'),ms:performance.now()-start}
      }
      const rs=view?window.survey.camera(...view):window.survey.street(number,moving)
      return {...rs,ms:performance.now()-start}
    },{view,number,moving,pose:poses[label]})
    await p.screenshot({path:dir+'/'+label+'.png'})
    console.log(label,stats[label].triangles,stats[label].calls,stats[label].ms)
  }
  writeFileSync(dir+'/stats.json',JSON.stringify({browser:browser.version(),stats,errors},null,2)+'\n')
  if(errors.length||stats.base.gl)process.exitCode=1
}finally{await browser.close()}
