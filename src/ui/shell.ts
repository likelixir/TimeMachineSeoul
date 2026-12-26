import {icon,iconButton} from './icons'
import {mapFigure} from './plan'
import {titles} from './exhibits'

const item=(action:string,shape:string,label:string)=>`<button data-action="${action}" aria-pressed="${action==='explore'}">${icon(shape,19)}<span>${label}</span></button>`
export function shell(){
  return `<header class="topbar">
    <button class="brand" data-action="home" aria-label="TimeMachineSeoul 처음 화면">
      <img src="${import.meta.env.BASE_URL}mark.svg" width="36" height="36" alt=""><span>TimeMachine<span>Seoul</span></span>
    </button>
    <nav class="navigation" aria-label="박물관">
      ${item('explore','explore','단지 탐험')}
      ${item('map','map',titles.map)}
      ${item('time','time',titles.time)}
      ${item('archive','archive',titles.archive)}
    </nav>
    <div class="utilities">
      ${iconButton('help','help','조작 안내',21)}
      ${iconButton('settings','settings','화면 설정',21)}
      <i></i>${iconButton('fullscreen','expand','전체 화면',20)}
    </div>
  </header>
  <main id="exhibit">
    <section id="viewer" class="view" aria-label="1975년 잠실 3단지 탐험">
      <div class="placeholder"></div>
      <canvas id="city" tabindex="0" aria-label="3D 잠실주공 3단지. 드래그로 시점을 바꾸고 건물을 선택하세요." aria-describedby="keys"></canvas>
      <div class="shade"></div>
      <div id="spots" class="spots"></div>
      <div id="floor-band" hidden aria-hidden="true"><b></b></div>
      <div id="regional" hidden>
        <div class="regional-title"><span>1975</span> 잠실주공 1~4단지 <small>경계 추정</small></div>
        <small class="regional-stat"></small>
        <div class="regional-labels"></div>
        <button class="regional-return" data-action="map-fit">${icon('locate',18)}3단지로 돌아가기</button>
      </div>
      <div class="intro">
        <p class="eyebrow"><i></i>1975년 계획도 속을 걷기</p>
        <h1>잠실주공 3단지</h1>
        <p class="context">5층 아파트 71동, 3,280가구의 터전.<br>1976년 완공에 앞서 그린 계획도를 따라가 봅니다.</p>
        <button class="about" data-action="basis">${icon('info',15)}주거열 위치 추정 · 복원 근거와 한계${icon('right',13)}</button>
      </div>
      <button class="compact-location" data-action="basis"><b>1975</b><i></i><span>잠실주공 3단지</span>${icon('info',15)}</button>
      <div class="daylight" aria-label="조명">
        <button data-action="day" aria-label="낮" aria-pressed="true">${icon('sun',18)}<span>낮</span></button>
        <button data-action="dusk" aria-label="해질녘" aria-pressed="false">${icon('dusk',19)}<span>해질녘</span></button>
      </div>
      <div class="tour" hidden></div>
      <button id="guide-caption" data-action="tour-info" hidden aria-live="polite" aria-atomic="true"><strong></strong><span></span>${icon('book',17)}</button>
      <div id="loading" role="status"><i></i><span>조감도 미리보기 · 3D 준비 중</span></div>
      <div id="offline" hidden></div>
      <button class="miniature" data-action="map" aria-label="배치도 비교 열기">
        <span class="mini-header">${icon('map',16)}<b>단지 배치도</b>${icon('expand',14)}</span>
        <span class="mini-map">${mapFigure('mini')}</span>
      </button>
      <div class="joystick" role="group" aria-label="도보 이동 조이스틱">
        <span>${icon('up',17)}${icon('right',17)}${icon('down',17)}${icon('back',17)}</span><i></i>
      </div>
      <div class="corner">
        <button class="north" title="도면 위쪽으로 정렬 · 진북 미보정" aria-label="도면 위쪽으로 정렬" data-action="north">
          <svg aria-hidden="true" viewBox="0 0 52 52"><circle cx="26" cy="26" r="23" fill="none" stroke="currentColor" stroke-dasharray="1 5.02" stroke-width="2.5" opacity=".26"/>
          <g id="needle"><path d="M26 5 19 26l7-2 7 2z" fill="#bc4929"/><path d="M26 47 19 26l7-2 7 2z" fill="#39413d"/><circle cx="26" cy="24" r="2.2" fill="#fffdf5"/></g></svg>
        </button>
        <div class="zoom-set">${iconButton('plus','plus','확대',21)}${iconButton('minus','minus','축소',21)}</div>
        ${iconButton('home','home','처음 시점으로',20,'home-btn')}
      </div>
      <div class="dock-area">
        <div id="close-items" role="group" aria-label="가까운 생활 소품" hidden></div>
        <div id="keys"></div>
        <div class="dock" role="group" aria-label="탐험 방식">
          <button data-action="aerial" aria-pressed="true">${icon('layers',20)}조감도</button>
          <button data-action="walk" aria-pressed="false">${icon('walk',21)}도보 탐험</button>
          <i></i>
          <button data-action="routes" aria-expanded="false">${icon('route',20)}탐방 코스${icon('up',15,'caret')}</button>
        </div>
        <section class="course-menu pop" hidden aria-label="탐방 코스"></section>
      </div>
      ${iconButton('hide','eye','도구 다시 표시',21,'show-tools')}
      <div id="toast" role="status" hidden></div>
    </section>
    <aside id="panel" hidden aria-labelledby="panel-title">
      <div class="panel-head"><div><button id="panel-back" class="icon-btn" data-action="back" aria-label="이전 기록" hidden>${icon('back')}</button>
        <h2 id="panel-title" tabindex="-1"></h2></div>${iconButton('close','close','패널 닫기',22)}</div>
      <div id="panel-body"></div>
    </aside>
  </main>
  <section id="settings" class="pop" aria-label="화면 설정" hidden>
    <div class="row"><h2>화면 설정</h2>${iconButton('settings','close','설정 닫기')}</div>
    <h3>렌더링 품질</h3>
    <div class="quality" role="group" aria-label="렌더링 품질">
      <button data-quality="low">낮음<small>Low</small></button>
      <button data-quality="balanced">균형<small>Balanced</small></button>
      <button data-quality="high">높음<small>High</small></button>
    </div>
    <p id="quality-note"></p>
    <label class="check"><input type="checkbox" id="markers" checked>장소와 생활 소품 이름표</label>
    <label class="check"><input type="checkbox" id="map-mini" checked>작은 배치도 표시</label>
    <button class="link-row" data-action="hide">${icon('eye',18)}<span>도구 숨기기</span><kbd>H</kbd></button>
  </section>
  <dialog id="modal" aria-labelledby="modal-title">
    <div class="panel-head"><h2 id="modal-title"></h2>${iconButton('dialog-close','close','대화상자 닫기',22)}</div>
    <div id="modal-body"></div>
  </dialog>`
}

export function keys(walk:boolean,mobile:boolean){
  if(mobile)return walk?'왼쪽 조이스틱으로 이동 · 드래그로 시선 돌리기':'드래그로 회전 · 두 손가락으로 확대'
  return walk?`<span class="keycaps">${['W','A','S','D'].map(key=>`<kbd>${key}</kbd>`).join('')}</span> 이동<i></i>드래그로 시선 돌리기<i></i>건물 선택`:
    `${icon('mouse',16)}드래그 회전<i></i>휠 확대·축소<i></i>건물 선택`
}

