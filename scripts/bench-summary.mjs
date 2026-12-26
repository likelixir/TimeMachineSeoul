/** Paired DPR 1 trials, reporting wall time including the first response to input. */
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder=new URL('../docs/bench/',import.meta.url)
const files=['performance.json','performance-2.json','performance-3.json']
const trials=files.map(f=>JSON.parse(readFileSync(new URL(f,folder),'utf8')))
const {version,cpu,node,os}=trials[0]
const report={files,version,cpu,node,os,viewports:[]}
for(const t of trials){
  assert.equal(t.version,version)
  assert.equal(t.cpu,cpu)
  assert.equal(t.os,os)
  assert.equal(t.build,'production')
  assert.deepEqual(t.errors,[])
  assert.equal(t.runs.length,2)
}
for(const v of [0,1]){
  const logs=trials.map(t=>t.runs[v])
  const {viewport,quality,renderer,size,requests}=logs[0]
  for(const r of logs){
    assert.deepEqual(r.viewport,viewport)
    assert.equal(r.quality,quality)
    assert.equal(r.renderer,renderer)
    assert.equal(r.error,0)
    assert.equal(r.size,size)
    assert.equal(r.requests,requests)
    for(const key of ['aerial','walkMotion','warmMotion']){
      const m=r[key]
      assert(m.frames>2 && Math.abs(m.wholeFps-m.frames*1000/m.elapsed)<1e-9)
    }
  }
  const series=f=>{
    const values=logs.map(f)
    assert(values.every(Number.isFinite))
    const sorted=values.toSorted((a,b)=>a-b)
    const round=v=>Math.round(v*100)/100
    return {values:values.map(round),median:round(sorted[1]),min:round(sorted[0]),max:round(sorted[2])}
  }
  function motion(key){
    return {fps:series(r=>r[key].wholeFps),afterReleaseMs:series(r=>r[key].settledAfterRelease),
      buffers:[...new Set(logs.flatMap(r=>r[key].buffers))],
      measuredFrames:series(r=>r[key].frames),durationMs:series(r=>r[key].elapsed),
      ...(key!=='aerial'?{metres:series(r=>r[key].distance)}:{})}
  }
  const data={viewport,quality,renderer,bytes:size,requests,
    firstContentMs:series(r=>r.fcp),firstPixelMs:series(r=>r.first),walkTransitionMs:series(r=>r.walk.switchTime),
    orbit:motion('aerial'),walk:motion('walkMotion'),secondWalk:motion('warmMotion')}
  report.viewports.push(data)
  console.log([viewport,quality,data.firstContentMs.median,data.firstPixelMs.median,
    data.walkTransitionMs.median,data.orbit.fps.median,data.walk.fps.median,
    data.secondWalk.fps.median,data.walk.afterReleaseMs.median])
}
writeFileSync(new URL('summary.json',folder),JSON.stringify(report,null,2)+'\n')
