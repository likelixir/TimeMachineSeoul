/**
 * Reproject the independently transcribed plan grid into local metres.
 * No drawing, image or network access is required. See docs/PLAN.md.
 */
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const planFile = new URL('../data/plan.json', import.meta.url)
const sourceFile = new URL('../data/sources.json', import.meta.url)
const round = n => Number(n.toFixed(5))
const objects = p => [p.site, ...p.buildings, ...p.facilities, ...p.roads, ...p.areas]

export function reproject(input) {
  const p = structuredClone(input)
  const {origin: [u0, v0], metersPerPixel: scale, imageSize: [w, h], anchors} = p.transform
  assert(Number.isFinite(scale) && scale > 0, 'Invalid scale')
  function project([u,v]) {
    assert(u >= 0 && u <= w && v >= 0 && v <= h, 'Point outside the normalized sheet')
    return [round((u-u0)*scale), round((v-v0)*scale)]
  }
  for (const a of anchors) a.world = project(a.uv)
  for (const o of objects(p)) {
    const {u,v,width,depth,angle,points} = o.pixels
    if (points) {
      o.geometry = {points: points.map(project)}
      if (o.kind === 'road') o.geometry.width = round(width*scale)
    } else {
      const [x,z] = project([u,v])
      o.geometry = {x,z,width:round(width*scale),depth:round(depth*scale),angle}
    }
  }
  p.boundary = p.site.geometry.points
  return p
}

/** Separating-axis test on oriented footprints. Adjacent shop walls may touch. */
function overlap(a, b) {
  const axes = box => {
    const t = box.angle * Math.PI/180
    return [[Math.cos(t), Math.sin(t)], [-Math.sin(t), Math.cos(t)]]
  }
  const ua=axes(a), ub=axes(b)
  for (const [x,z] of [...ua,...ub]) {
    const dot = ([u,v]) => Math.abs(x*u+z*v)
    const sum = a.width*dot(ua[0])+a.depth*dot(ua[1])+b.width*dot(ub[0])+b.depth*dot(ub[1])
    if (Math.abs(x*(b.x-a.x)+z*(b.z-a.z)) >= sum/2 - .0001) return false
  }
  return true
}

function inside([x,z], points) {
  let found=false
  for (let i=0,j=points.length-1;i<points.length;j=i++) {
    const [xi,zi]=points[i], [xj,zj]=points[j]
    if ((zi>z)!==(zj>z) && x < xi+(xj-xi)*(z-zi)/(zj-zi)) found=!found
  }
  return found
}

export function validatePlan(p, sources) {
  const ids=new Set(sources.map(s=>s.id))
  const seen=new Set(), numbers=new Set()
  const boxes=[...p.buildings,...p.facilities]
  const strips=[]
  assert.equal(ids.size,sources.length,'Duplicate source id')
  assert(p.transform.anchors.length>=3 && p.transform.source_ids.every(id=>ids.has(id)))
  assert.equal(new Set(p.clusters.map(c=>c.group)).size,p.clusters.length,'Duplicate cluster')
  for (const a of objects(p)) {
    assert(a.id && !seen.has(a.id), 'Duplicate id '+a.id)
    seen.add(a.id)
    assert(a.era && a.source_ids.length && a.source_ids.every(id=>ids.has(id)), 'Invalid evidence '+a.id)
    assert(a.notes && ['verified','inferred','illustrative','unknown'].includes(a.evidence_status), a.id)
    assert(Number.isFinite(a.confidence) && a.confidence >= 0 && a.confidence <= 1, a.id)
    const g=a.geometry
    if (g.points) {
      assert(g.points.length >= (a.kind==='road'?2:3), a.id)
      assert(g.points.every(x=>x.length===2 && x.every(Number.isFinite)),a.id)
    } else {
      assert(g.width>0 && g.depth>0 && [g.x,g.z,g.width,g.depth,g.angle].every(Number.isFinite), a.id)
      const t=g.angle*Math.PI/180
      for (const i of [-.5,.5]) for (const j of [-.5,.5]) {
        const x=g.x+i*g.width*Math.cos(t)-j*g.depth*Math.sin(t)
        const z=g.z+i*g.width*Math.sin(t)+j*g.depth*Math.cos(t)
        assert(inside([x,z],p.boundary), 'Footprint outside boundary '+a.id)
      }
    }
    if (a.kind==='road') {
      assert(g.width>0 && Number.isFinite(g.width), a.id)
      for (let i=1;i<g.points.length;i++) {
        const [x,z]=g.points[i-1], [x2,z2]=g.points[i]
        const width=Math.hypot(x2-x,z2-z)
        assert(width>0, 'Empty strip '+a.id)
        strips.push({id:a.id,x:(x+x2)/2,z:(z+z2)/2,width,depth:g.width,angle:Math.atan2(z2-z,x2-x)*180/Math.PI})
      }
    } else if (a.kind==='residential') {
      assert(p.clusters.some(c=>c.group===a.group), 'Missing cluster for '+a.id)
      if (a.number===null) {
        assert(a.numberStatus==='unknown' && a.evidence_status!=='verified', a.id)
      } else {
        const row=p.inventory.groups.find(g=>g.type===a.type)
        assert(a.numberStatus==='verified', 'Number needs independent confirmation '+a.id)
        assert(Number.isInteger(a.number) && a.number>=row.min && a.number<=row.max && !numbers.has(a.number), a.id)
        assert(!a.candidateNumber && Array.isArray(a.numberSourceIds) && a.numberSourceIds.length &&
          a.numberSourceIds.every(id=>a.source_ids.includes(id)), 'Cite a source for the individual number '+a.id)
        numbers.add(a.number)
      }
    }
  }
  for (const [i,a] of boxes.entries()) {
    for (const b of boxes.slice(i+1)) assert(!overlap(a.geometry,b.geometry), a.id+' overlaps '+b.id)
    for (const b of strips) assert(!overlap(a.geometry,b), a.id+' in roadway '+b.id)
  }
  // A continuous path should exist from the northern arterial to every road.
  // Polylines are internally connected, even when two consecutive strips just touch.
  const links=new Map(p.roads.map(r=>[r.id,new Set()]))
  for (const [i,a] of strips.entries()) for (const b of strips.slice(i+1)) {
    if (a.id!==b.id && overlap(a,b)) {
      links.get(a.id).add(b.id)
      links.get(b.id).add(a.id)
    }
  }
  const connected=new Set(['road-north'])
  for (const id of connected) for (const next of links.get(id)) connected.add(next)
  for (const id of links.keys()) assert(connected.has(id), 'Disconnected roadway '+id)
  const inv=p.inventory
  // Baseline transcription. Update these only alongside a documented source correction.
  assert.deepEqual(inv.groups.map(r=>[r.type,r.min,r.max,r.buildings,r.households]),
    [[15,301,367,67,3000],[17,368,371,4,280]], 'Review the group ledger')
  assert.deepEqual(inv.facilities,{mall:1,rice:4,coal:4})
  assert.equal(p.facilities.length,9)
  for (const c of p.clusters) assert.equal(p.buildings.filter(b=>b.group===c.group).length,c.count)
  for (const g of inv.groups) {
    assert.equal(g.max-g.min+1,g.buildings)
    assert.equal(p.buildings.filter(b=>b.type===g.type).length,g.buildings)
  }
  for (const [kind,n] of Object.entries(inv.facilities)) assert.equal(p.facilities.filter(b=>b.kind===kind).length,n)
  assert.equal(inv.groups.reduce((s,g)=>s+g.households,0),inv.totalHouseholds)
  assert.equal(inv.groups.reduce((s,g)=>s+g.buildings,0),inv.totalBuildings)
  assert.equal(p.buildings.length,inv.totalBuildings)
  assert.equal(inv.totalBuildings,71)
  assert.equal(inv.totalHouseholds,3280)
  assert(inv.source_ids.every(id=>ids.has(id)))
  assert.deepEqual(p,reproject(p),'Regenerate world coordinates using --write')
  return {clusters:p.clusters.length, buildings:p.buildings.length, households:inv.totalHouseholds,
    confirmedNumbers:numbers.size, facilities:p.facilities.length, roads:p.roads.length,
    stripsChecked:strips.length, adjacentAreas:p.areas.length}
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const input=JSON.parse(readFileSync(planFile,'utf8'))
  const data=process.argv.includes('--write') ? reproject(input) : input
  const sources=JSON.parse(readFileSync(sourceFile,'utf8'))
  const stats=validatePlan(data,sources)
  if (process.argv.includes('--self-test')) {
    const faults=[
      ['coordinate drift',p=>p.buildings[0].geometry.x++,false],
      ['road overlapping a house',p=>{p.roads[4].pixels.points=[[825,584],[925,584]]}],
      ['disconnected path',p=>{p.roads.find(r=>r.id==='footway-9').pixels.points=[[980,627],[993,623]]}],
      ['two coincident houses',p=>{p.buildings[0].pixels=p.buildings[1].pixels}],
      ['type count',p=>{p.buildings[0].type=17}],
      ['unknown source',p=>p.buildings[0].source_ids.push('absent')],
      ['unverified number',p=>{p.buildings[0].number=301}],
      ['number without evidence',p=>{Object.assign(p.buildings[0],{number:301,numberStatus:'verified',candidateNumber:null})}],
      ['number with uncited evidence',p=>{Object.assign(p.buildings[0],{number:301,numberStatus:'verified',candidateNumber:null,numberSourceIds:['absent']})}],
      ['number out of range',p=>{p.buildings[0].number=399;p.buildings[0].numberStatus='verified'}],
      ['duplicate id',p=>{p.buildings[0].id=p.buildings[1].id}],
      ['ledger sum',p=>p.inventory.groups[0].households++],
      ['missing shop',p=>p.facilities.splice(1,1)],
      ['house outside site',p=>{p.buildings[0].pixels.u=1200}]
    ]
    for (const [name,change,project=true] of faults) {
      const copy=structuredClone(data)
      change(copy)
      assert.throws(()=>validatePlan(project?reproject(copy):copy,sources),name)
    }
    const other=structuredClone(data)
    other.transform.origin=[1000,650]
    other.transform.metersPerPixel=1.98
    assert.deepEqual(validatePlan(reproject(other),sources),stats)
    console.log('Detected '+faults.length+' injected data errors and validated an alternative transform.')
  }
  if (process.argv.includes('--write')) writeFileSync(planFile, JSON.stringify(data,null,2)+'\n')
  console.log(JSON.stringify(stats))
}
