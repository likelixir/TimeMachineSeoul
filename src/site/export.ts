import {plan} from '../records'
import data from '../../data/site.json'
import osm from '../../data/site-osm.json'
import {base,fit,refs,way,geographic,paths} from './geo'
import type {XY} from '../types'

const pos=(p:XY)=>geographic(p).map(n=>+n.toFixed(7))
function ring(pts:XY[],outer=true){
  const result=pts.map(pos)
  const [a,b]=result[0],[c,d]=result.at(-1)!
  if(a!==c||b!==d)result.push([a,b])
  let area=0
  for(let i=1;i<result.length;i++){
    const [u,v]=result[i-1],[x,y]=result[i]
    area+=(u-a)*(y-b)-(x-a)*(v-b)
  }
  if((area>0)!==outer)result.reverse()
  return result
}

// Share only contextual features. No pin, residences, inferred historical
// polygons, or made-up water widths are written into the GIS file.
export function gisFeatures(){
  const feature=(id:string,title:string,item:typeof data.alignment|typeof data.modern|typeof data.hypotheses,
      geometry:{type:string,coordinates:number[][]|number[][][]},extra:Record<string,unknown>={})=>({
    type:'Feature',id,geometry,properties:{title,era:item.era,evidence_status:item.evidence_status,
      confidence:item.confidence,source_ids:item.source_ids.join(','),notes:item.notes,...extra}
  })
  return {type:'FeatureCollection',name:'잠실 3단지 · 송파강 경로 가설 및 도식 비교용',
    attribution:osm.source.attribution,license:osm.source.license_url,source:osm.source.url,
    features:[
      feature('trizium','트리지움 주거지 · 지적 경계 미확인',data.modern,
        {type:'Polygon',coordinates:base.block.map((id,i)=>ring(way(id),i===0))}),
      feature('plan','1975년 도식의 임시 변환 · 실측 경계 미확인',data.alignment,
        {type:'Polygon',coordinates:[ring(plan.boundary.map(fit.forward))]}),
      ...paths.map((line,i)=>feature('scenario-'+(i?'B':'A'),i?'B · 남쪽 굴곡 가설':'A · 직선 비교 가설',
        data.hypotheses,{type:'LineString',coordinates:line.map(pos)})),
      ...refs.map((r,i)=>feature('pair-'+(i+1),r.title,data.alignment,
        {type:'LineString',coordinates:[pos(fit.forward(r.model)),pos(r.ground)]},
        {osm_node:r.node,role:r.fit?'fit':'check',difference_m:+fit.distances[i].toFixed(2)}))
    ]}
}
