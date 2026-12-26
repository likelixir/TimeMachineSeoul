import type {Museum} from '../scene/controller'
import {byId,offer} from '../records'
import architecture from '../../data/architecture.json'
import {world} from '../scene/math'

const won=(v:number)=>v.toLocaleString('ko-KR')+'원'
const amounts=offer.prices.map(p=>p.advertised)
const low=Math.min(...amounts),high=Math.max(...amounts)
const states=(price:number)=>price===high?'가장 높음':price===low?'가장 낮음':''
export function offeredPrices(floor:number){
  const rows=offer.prices.slice().sort((a,b)=>b.floor-a.floor)
  return `<article class="story purchase">
    <p class="kicker">1975년 9월 6일 · 잠실지구 AID 15평형</p>
    <h2>몇 층이 가장 비쌌을까요?</h2>
    <p>경향신문에 실린 입주자 모집 공고를 인용한 연구에서 다섯 층의 가격을 찾았습니다. 층을 눌러 모형에서 높이를 살펴보세요.</p>
    <div class="price-chart" role="group" aria-label="1975년 9월 공고 금액과 모형의 층 선택">
      <div class="chart-head"><span>층</span><span>공고 주택가격</span><span>입주금</span></div>
      ${rows.map(r=>`<button data-floor="${r.floor}" aria-pressed="${r.floor===floor}" aria-label="${r.floor}층, 공고 주택가격 ${won(r.advertised)}, 입주금 ${won(r.occupancy)}">
        <span>${r.floor}층</span><b>${won(r.advertised)}</b><span>${won(r.occupancy)}</span>
      </button>`).join('')}
    </div>
    <output id="price-compare" aria-live="polite">${priceDifference(floor)}</output>
    <p class="fineprint">입주금은 당시 공고의 주택가격에서 융자금과 분할 납부액을 뺀 금액입니다. 모두 당시 원화입니다.</p>
    <p class="callout"><b>잠실지구 공고와 모형 예시</b><br>공고상 금액을 3단지의 한 모형에 표시했습니다. 이 동의 번호나 실거래가는 확인되지 않았습니다. 신문 원본은 대조하지 못했습니다.</p>
    <h3>한 지붕 아래의 가격 차이</h3>
    <p>2층과 3층의 주택가격은 같았습니다. 가장 낮은 5층과의 차이는 ${won(high-low)}입니다. 가격을 정한 구체적인 이유나 당시 입주자의 선호는 이 공고만으로 알 수 없습니다.</p>`
}
export function priceDifference(floor:number){
  const r=offer.prices.find(p=>p.floor===floor)!
  const delta=r.advertised-low
  const label=states(r.advertised)
  return `<b>${floor}층${label?' · '+label:''}</b><span>${delta?'5층보다 '+won(delta)+' 높습니다.':'2·3층보다 '+won(high-low)+' 낮습니다.'}</span>`
}

/** The callout is an annotation in the plane of the front rails. There are
 * no clickable apartments, units or floor plans behind it. */
export function projectFloor(band:HTMLElement,museum:Museum,floor:number){
  const b=byId.get(offer.model.geometry.host)!
  const {base,storey,balcony}=architecture.geometry
  const [x,z]=world(b.geometry,0,b.geometry.depth/2-.76+balcony-.149)
  const lowY=base+(floor-1)*storey
  const bottom=museum.project(x,lowY,z),top=museum.project(x,lowY+storey,z)
  band.hidden=!top.visible||!bottom.visible||top.y<0||bottom.y>museum.height
  if(band.hidden)return
  band.style.top=top.y+'px'
  band.style.height=bottom.y-top.y+'px'
  const tag=band.firstElementChild as HTMLElement
  tag.textContent=floor+'층'
}
