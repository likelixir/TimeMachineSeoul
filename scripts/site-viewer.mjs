// A single-file 2D viewer. No local server, network, or WebGL is needed.
import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import assert from 'node:assert/strict'

const target=process.argv[2]||'.work/TimeMachineSeoul-GIS.html'
const read=p=>readFileSync(p,'utf8')
const embed=(p,type)=>'data:'+type+';base64,'+readFileSync(p).toString('base64')
const [{output}]=await build({
  configFile:false,publicDir:false,logLevel:'error',
  build:{write:false,lib:{entry:'src/site/exhibit.ts',formats:['iife'],name:'SiteViewer'}}
})
const css=output.find(o=>o.fileName.endsWith('.css')).source
const code=output.find(o=>o.type==='chunk'&&o.isEntry).code
  .replaceAll('/mark.svg',embed('public/mark.svg','image/svg+xml'))
  .replaceAll(/<\/script/gi,'<\\/script')
assert(!code.includes('mark.svg')&&code.includes('data:application/json'))
const shared=read('src/ui/style.css').split('#museum{display:grid')[0]
  .replace(/^@import .*$/gm,'').replace(/\/fonts\/\w+\.woff/g,f=>embed('public'+f,'font/woff'))
const {box,tilt}=JSON.parse(read('docs/site/plate.json'))
const poster=embed('docs/site/plate.jpg','image/jpeg')
const html=`<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TimeMachineSeoul · 3단지와 옛 송파강</title>
<style>${shared}${css}
main{height:100%;display:grid;align-content:center;justify-items:center;text-align:center;gap:18px;padding:15px}
#reopen{background:#164f48;color:white;font-size:16px;padding:12px 20px;border-radius:8px}
</style>
<body><main><h1>3단지와 옛 송파강</h1>
<p>인터넷 없이 지리 비교 지도를 열 수 있습니다. 사료 링크는 인터넷 연결이 필요합니다.<br>이 파일은 1975년 모형의 고정 조감도를 사용합니다. 도보 탐험은 전시 실행본에서 이용하세요.</p>
<button id="reopen">지도 다시 열기</button></main>
<script type="text/plain" id="font-license">${read('public/fonts/OFL.txt')}</script>
<script>${code}
const plate=new Image()
plate.src='${poster}'
const scene={surveyPlate(canvas,w,h,[x,y],tilt){
  if(tilt!==${tilt})throw Error('시점 변경 후 조감도를 갱신해 주세요.')
  const [u,v,d,e]=${JSON.stringify(box)}
  const ctx=canvas.getContext('2d')
  ctx.scale(canvas.width/w,canvas.height/h)
  ctx.drawImage(plate,u-x+w/2,v-y+h/2,d,e)
}}
const openMap=()=>{
  SiteViewer.openSite([0,0],()=>plate.naturalWidth?scene:undefined)
  document.querySelector('#site h2').title='오프라인 지도 · 고정 조감도 사용'
}
document.getElementById('reopen').onclick=openMap
plate.decode().then(openMap,openMap)
</script></body></html>`
mkdirSync(dirname(target),{recursive:true})
writeFileSync(target,html)
console.log(target,Buffer.byteLength(html),'bytes')
