# TimeMachineSeoul 작업 기록

**마지막 상태** · [3단지 지리좌표 비교](#3단지-지리좌표-비교)에서 재개한다. 아래 진행 중 표시는 해당 시점의 기록이다. 설치와 조작은 [README](README.md), 연구 보완점은 [다음 조사 순서](RECONSTRUCTION.md#다음-조사-순서)를 본다.

모든 시각은 UTC. 2026-12-26 01:12 착수, 최대 05:12 종료. 이 저장소의 work 브랜치에서만 작업한다. 기존 /workspace/ts3d는 도구와 이전 기기 점검 기록으로 보존한다.

## 01:14 환경 및 사료 조사

- [x] 빈 저장소, 시스템 Chromium 및 Blender, 4 CPU와 실제 16 GiB 메모리 한도 확인.
- [x] 서울기록원 1975년 배치도와 1976년 완공 해설 구별. 원본 이용 표시는 미확인, 서버와 저장소에 사본을 두지 않는다. 허가받은 이용자 파일만 로컬 대조 예정.
- [ ] 독립 사료 대조와 건물 판독, 단위 변환 및 검증
- [ ] 두 동과 골목으로 시각 실험 및 동일 카메라에서 세 차례 개선
- [ ] 전체 배치, 생활시설, 한국어 탐험 인터페이스, 모바일, 자료 대조 및 시간 여행
- [ ] 실제 E2E, 성능, 독립 검수, 검증 수정과 자료 보존

마지막 성공 명령은 `git status -sb`, `blender --version`이다. 다음은 npm 의존성 설치와 대표 골목의 설계다.

## 01:23 골목 원형 01

- 의존성 설치 및 로컬 실행, 2동 모형, 기하 창호와 난간, PBR·HDR 생성기 완성. 수집한 사진은 이용 조건과 번호판 노출을 검토해 공개본 5장만 앱에서 사용한다.
- `npm run check`와 `node scripts/slice.mjs 01 front rear` 성공. 1440×810 첫 시각 검증은 QA.md 참조. 서버는 `npm run dev -- --strictPort`로 시작. 셸 기본 격리에서 SUID 초기화가 안 되므로 Chromium 자체 샌드박스를 켠 상태로 승인된 로컬 캡처 명령을 썼다.
- 다음 작업은 대표 장면의 음영과 표면 개선, Cycles와 같은 위치의 비교, 전체 단지 확장 순서다.

## 01:30 골목 원형 02와 사료 대조

- 01·02의 Three.js와 같은 시선 Cycles 렌더 확인. 동선과 식재 개선. `node scripts/slice.mjs 02 agx front rear`, `../ts3d/photo/lts/bin/python scripts/render_reference.py -- 960 10 docs/iterations/02/cycles.png` 성공.
- 5개 사진과 출처 파일 기록. `node scripts/plan-transform.mjs`의 71개 윤곽, 7개 묶음, 9개 시설과 중심선 검산 성공. 개별 동 번호를 확정하지 않았다.
- 다음은 건물의 반복 부재용 Cycles 음영 계산과 낮은 단계의 모델, 체험 소품을 검증한다.

## 01:37 골목 원형 03

- `node scripts/export.mjs`, `../ts3d/photo/lts/bin/python scripts/bake.py`, `../ts3d/.venv/bin/python scripts/pack_bake.py` 성공. 샘플을 내보내고 중립광 두 채널을 계산해 앱용 WebP로 압축했다.
- `node scripts/slice.mjs 03 flat front rear`와 Cycles 기준 렌더, `node scripts/plan-transform.mjs --self-test` 통과. 경로 단절 검사를 추가해 12개 잘못된 입력을 모두 검출한다.
- 다음은 전체 생성에 앞선 네 번째 골목 검토와 원거리 입면 렌더 비용 비교.

## 01:54 골목 원형 04와 단지 확장

- [x] 4단계 골목 시각 검증과 CPU Cycles 1920×1080 참조 렌더. 거리·건물·점포·식재·전선·5개 탐험 경로를 통합.
- [x] 71개 주거동 도식 및 9개 생활시설의 수량·위치 검산. 계획도 개별 번호는 미판독 상태를 유지.
- 마지막 성공 명령은 `node scripts/views.mjs study balanced north angle close west center high full long 0 2 3 1 4`다. 원형 검증은 `node scripts/slice.mjs 04 moving dusk`로 실행. 최초 전체 조감도의 안개와 도로 문제를 QA.md에 남겼다.
- 다음은 조감도 거리감·선택·걷기의 검증, 한국어 사용자 화면, 배치도 및 시간별 사료 대조, 실제 E2E와 배포용 로컬 빌드.

## 02:13 첫 통합 화면

- [x] 한국어 조감도와 도보, 화면 표지, 위치별 기록, 5개 탐방 동선, 해질녘, 품질 전환, 작은 배치도.
- [x] 동시 배치도와 3D 선택, 원도 링크와 권한 보유 파일의 기기 내 겹치기, 확대와 수동 맞춤, 네 기준점과 인접 구역.
- [x] 1975·1996·2005·현재 비교 패널, 이용 조건을 확인한 사진 5개와 출처, 25건의 검색, 쌀·연탄 생활사. 서울기록원 원도 파일은 미수록.
- `npm run build` 1차, `npm test` 22건, `node scripts/capture.mjs qa02 both` 19개 화면, `node scripts/performance.mjs qa02` 성공. 개발 서버는 127.0.0.1:5173. 캡처는 해당 서버가 실행 중이어야 한다.
- 다음은 소프트웨어 렌더링 속도, 사진 비교 시선과 모바일 스크롤, 지붕 반복, 점포 표면 개선 및 E2E, 문서 완성, 재설치·프로덕션 검증 순서다.

## 02:30 단지 화면 03 및 통합 검사

- [x] 거리에서 건물·상점을 고르는 동작, 원도 파일 수명, 화질 복귀, 5개 비교 카메라, 휴대폰 제스처와 WebGL 미지원 안내를 로컬 Chromium에서 검사했다. 7개 시나리오를 모두 통과했다.
- [x] 1차 독립 검수의 17평형 표기와 후대 사진 비교 의견을 반영했다. 스크롤·확대창·좁은 화면과 움직임 속도를 개선했다. 서울연구원 회고 자료와 재건축 인가 보도를 대조해 총 27개 자료를 기록했다.
- 마지막 성공 명령은 `npm run test:e2e`, 사료를 추가한 뒤에는 `npm run check && npm test && node scripts/plan-transform.mjs --self-test`이다. 개발 서버가 종료됐을 때 `npm run dev -- --strictPort`로 재개한다. Playwright는 독립적으로 4173 포트를 사용한다.
- 다음은 원경과 보행 중 화질, 비교 카메라의 연속성, 안내 접근성 개선과 부하 측정, 문서 및 재설치 검증이다. 고해상도 원도 미확보와 개별 동 대응 미확인은 계속 명시한다.

## 02:52 인접 단지와 비교 시점

- [x] 30건의 출처를 20계열로 구분했다. 송파구의회 1996년 회의록, 1976년 도면을 다룬 두 연구, 서울기록원 이용약관을 추가로 검독했다. 배치 해설과 평행열 단순화의 차이는 앱과 [판독 문서](docs/PLAN.md)에 남겼다.
- [x] 배치도와 연동하는 인접지 입체 도식, 1996년 당시 4개 단지 규모, 사진 이동에 따라 바뀌는 비교 카메라를 추가했다. 가려진 대상의 일부 생략, 앵글에 따른 유리 반사, 지평선과 가게 모형을 조정했다.
- [x] `npm run validate && npm run build` 성공. 165개 기록, 자료 30건과 5개 JPG의 무결성, 리소스 37개, 단위 검사 26건, 좌표 오류 주입 12건 통과. Chromium `npm run test:e2e` 7/7, `node scripts/capture.mjs qa04 both` 21장과 `node scripts/performance.mjs qa04` 완료.
- 다음은 데스크톱 이동 성능 보정, 표시 자료와 모형 세부의 연결, 원도 맞춤 보강, 최종 문서와 새 디렉터리 설치 확인이다. `npm run dev -- --strictPort`의 로컬 서버가 실행 중이다.

## 03:15 배치도 보정과 후대 사진 단서

- [x] 기준점 3개와 검산점 1개, 정밀 비교 카메라, 1996년 사진 네 점에서 단서 여덟 곳을 연결했다. 화분과 안테나 모형은 해당 단서를 읽는 동안만 표시한다. 장면의 먼 산·벽면 유리 반사·지붕과 도로를 보완했다.
- [x] `npm run validate` 33건, 배치도와 시간 여행 2건, 사진 주석과 자동 도착 2건의 Playwright 선택 검사 통과. `node scripts/slice.mjs 05 moving dusk front rear`와 `node scripts/details.mjs details02 both` 성공. 모바일 사진 설명은 이 점검 결과로 배치를 수정했다.
- 다음은 잠실 AID 15평형 공고를 인용한 2016년 논문의 자료 구분, 새 Cycles 기준 렌더와 모바일 재검사, 첫 화면 지연 개선 및 최종 검증이다. 개발 서버는 5173에서 실행 중이다.

## 03:29 층별 공고와 CPU 기준 렌더

- [x] 사료 31건을 21계열로 관리한다. 3단지 연월 차이를 병기했다. 잠실지구 AID 15평형 공고를 층별로 대조하고 모형의 같은 높이를 표시한다.
- [x] 새 골목의 CPU 1920×1080 기준 이미지와 WebGL 비교, 가격·정합 프로덕션 시나리오 2건, 데스크톱·모바일 8개 장면과 `npm run validate` 34건을 확인했다. 초기 화면용 이미지는 `node scripts/poster.mjs`로 갱신한다.
- 다음은 독립 검토에서 발견한 패널 이동·사진 회전·키보드 포커스·큰 파일 처리 수정과 성능·거리 점검, 최종 재설치 및 문서화다. 5173은 개발 서버다.

## 03:34 독립 검토 반영

- [x] 공고와 사진 8개에서 가로 회전 시 높이 도약 보정, 뒤로 가기와 선택·시점 복구, 도판 헤더·키보드 처리, 모바일 사진과 확대 주석 개선. 독립 검토자가 제안한 단지 내 시작점 80개와 5개 길의 검산은 기존 보행 테스트와 대조했다.
- [x] `npm run validate` 38건, 회귀 검사 2건과 배치도 등 추가 검사 4건 통과. 다음은 1977년 현장 기사와 조경 회고의 범위를 나누고, 자동 걷기 해설과 화단 연출을 보강하는 일이다.

## 03:44 해설과 정원 산책

- [x] 매일경제 1977년 현장 보도, 2001년 동아일보와 손정목의 조경 회고를 대조했다. 34개 사료, 24계열, ID가 있는 206개 기록이다.
- [x] 길 위의 해설 18개와 출처가 있는 대본, 가까이서 볼 수 있는 조경과 여섯 번째 길을 추가했다. 11개 구간의 간섭을 점검하고 동선 한 곳의 침범을 해결했다. `node scripts/guides.mjs guide01`, `node scripts/views.mjs garden02 high 0 bench flower grove 2 5`, `npm run validate` 통과.
- 다음은 원경과 중경 시각 보강, 웹 성능 검증, 실행·근거 문서, 최종 빌드와 전체 E2E다. 5173에서 개발 모드 실행 중.

## 03:56 조감도와 이동 부하

- [x] 연석, 포장 이음새, 중경 난간, 먼 산과 지면 연결을 보완했다. 이동 경량화 후 `npm run validate` 42건과 `node scripts/capture.mjs check09 desktop`을 통과했다. 5173 개발 서버를 계속 사용한다.
- 다음은 지도 좌표 판독과 관리 절차, 대표 구간의 동일 시점 비교, 전체 브라우저 검사, 최종 캡처와 문서화다.

## 04:04 묶음 안의 위치와 동일 화각 대조

- [x] 모형별 도식과 3D 좌표, 같은 묶음 선택, 사료 번호 확인 절차를 추가했다. `npm run plan:apply`, `npm run validate`, 6개 코스, 배치도 키보드 재검사, `node scripts/learning.mjs ledger01`을 통과했다.
- [x] `node scripts/stills.mjs pilot`으로 1920×1080 같은 시점 WebGL 캡처를 추가했다. `node scripts/visual-check.mjs dev`로 검증한 비교 페이지는 5173의 `/docs/visual.html`이다.
- 다음은 거리에서 생활 소품과 해설을 바로 연결한 뒤, 문서·사용성·성능·전체 검증으로 이어간다.

## 04:13 생활 소품 35곳과 시작 안내

- [x] 체험 소품 네 유형에 자체 설명도와 출처를 붙였다. 터치 한 번에 두 동작이 실행되는 문제와 1px 조작 영역 겹침을 수정했다. `npm run test:e2e -- --grep "소품|조감도 · 드래그"` 3건, `node scripts/items.mjs items04 mobile`을 통과했다. README의 설치·탐험·자료 대조 안내를 작성했다.
- 다음은 복원 설계·재생성 문서, 최종 화면 품질 검토, 성능·실행본 및 자동검사 전체 확인이다. 개발 서버는 계속 5173에서 실행 중이다.

## 04:26 사진에서 보행으로, 교차부 재검증

- [x] 복원 설계와 데이터 관리·자산 재생성 문서를 작성했다. 거리 시점 4개와 방향 도식, 교차로의 연석·보도·중앙분리대 수정, 4회 반복 사용 검사를 마쳤다. `npm run validate` 50건, `node scripts/compare.mjs stand02`, `node scripts/poster.mjs` 성공.
- `npm run test:e2e` 전체 실행에 착수했다. 이후에는 4173에서 `node scripts/test-server.mjs`로 빌드 결과를 열고 최종 캡처, 성능·자원 계측, 깨끗한 설치 검증을 수행한다. 개발 포트는 5173이다. 임시 고화질 사진은 최종 빌드로 다시 캡처한다.

## 04:35 실행본과 작은 화면 검증

- [x] `npm run test:e2e` 전체 15건 통과. 전시 단독본을 묶고 별도로 열어 가로 화면과 세로 화면을 검사했다. 568×320 등의 조작 버튼 겹침을 고친 뒤 `node scripts/sizes.mjs widths03 small` 28개 조합 모두 통과.
- 4173에 남았던 자체 시험 서버를 종료하고 작은 화면 수정이 들어간 프로덕션 빌드로 통합 검사를 다시 시작했다. 다음은 새 폴더에 설치·실행, 캡처와 독립 성능 계측, 최종 압축과 검사다.

## 04:45 새 설치, 최종 통합 검사와 독립 실행본

- [x] `ae0299e`의 새 폴더에서 캐시 기반 설치, `npm run validate`, `npm run build`, 개발·프리뷰 서버 재확인에 성공했다. `npm run test:e2e`가 15/15 통과했다. 실행본을 별도 폴더에 풀고 4173에서 `node scripts/serve.mjs`로 열었다. `LOCAL_PREVIEW=1 node scripts/capture.mjs final both`, `node scripts/compare.mjs final preview`, `node scripts/sizes.mjs widths04 preview`, `node scripts/performance.mjs final preview` 성공.
- [x] 1975년 시정사진의 13평형 기록과 1976년 1단지 15평형 사례를 분리해 SOURCES.md에 보충했다. 첫 화면 3D와 도보·사진·모바일 캡처를 보관했다.
- 다음은 High 무도구 캡처, 일반 URL·고해상도 모바일·반복 계측, 전시 보조 사진첩과 3D 보행 영상의 검증이다. `scripts/reel.mjs`의 중간 프레임은 `.work/reel-너비-fps`에 보존하며 같은 명령으로 재개할 수 있다.

## 04:52 보행 영상 표본과 그래픽 연결 복구

- [x] 단독 실행본의 사진 대조·8가지 외관 세부 단서·원도 맞춤·다른 크기의 보기·가게 앞 소품·상가 안내와 4회 반복 사용 검사에 성공했다. `node scripts/stills.mjs district preview`로 6장의 1920×1080 화면을 저장했다. `node scripts/gallery-check.mjs`로 원본 캡처 및 단독 사진첩 각 19장과 확대, 탐색을 확인했다.
- [x] `node scripts/reel.mjs sample 1280 24`로 6곳의 대표 시점 18개를 점검했다. `node scripts/player-check.mjs`에서 강제로 WebGL 컨텍스트를 잃게 한 뒤 복구에 성공했다. 복구 전 흰 배경과 쓸 수 없는 버튼이 보인 문제를 `#offline`이 표시될 때만 적용되는 CSS로 수정하고 `npm run validate` 50건을 확인했다. 새 프로덕션 빌드의 두 JS 파일은 파일 이름을 정규화해 비교했을 때 수정 전과 동일하다.
- 다음은 수정된 실행본의 연결 중단과 복구 재검사, 제어 코드와 영상·캡처 확인, 최종 파일 검사다.

## 04:57 최종 실행본과 검증 자료

- [x] 그래픽 컨텍스트를 잃은 뒤 미리보기와 다시 열기 버튼이 나타나고 조작이 복구되었다. `npm run test:e2e -- --grep "WebGL|3D 로딩"` 2/2와 `node scripts/player-check.mjs` 성공. 새 폴더에서 설치·검사·빌드한 `5583554`의 결과가 최종 실행용 ZIP의 49개 정적 파일과 같았다.
- [x] 세 차례 프로덕션 계측, `node scripts/bench-summary.mjs`, `python3 scripts/check-delivery.py`, 실행본·로컬 응답·사진첩 대조를 통과했다. 최종 캡처 99장과 두 동 시험 구간부터 전체 단지까지의 반복 결과를 보존했다.
- `node scripts/reel.mjs render 1280 20` 실행 중. 26초 분량, 520프레임 목표다. 개발 서버 5173의 `scripts/views.html`을 사용한다. `.work/reel-1280-20`에 각 프레임과 카메라 기록을 보존한다. 다음은 동영상과 전체 소스 압축 파일 검사다.

## 05:04 사료 대장과 압축본에서의 재검사

- [x] `node scripts/evidence-index.mjs --write` 후 검산과 양방향 자료 탐색을 확인했다. 210개 행의 상태는 확인 23, 추정 57, 연출 94, 미확인 36이다. 사진이나 시대별 자료의 확인 표시는 개별 동을 검증했다는 뜻과 구별한다. 신규 사료 수정 절차는 RECONSTRUCTION.md와 대장에 남겼다.
- [x] `95dd704`를 임시 압축해 ZIP 439개 파일의 일치를 확인했다. 문서 변경 뒤 이전 ZIP을 대조했을 때 수정된 RECONSTRUCTION.md를 검출했다. 최종 대조에는 `scripts/check-source.py`를 사용한다.
- `npm run test:e2e -- --config scripts/playwright-player.config.mjs`로 별도 폴더에 푼 최종 실행용 ZIP에서 전체 검사를 진행 중이다. 재생 성능은 이 검사와 보행 영상 렌더를 동시에 돌리기 전에 별도로 계측했다.

## 돌아볼 로컬 커밋

단계별 도판과 측정치는 [QA.md](QA.md), 독립 검토는 [별도 기록](docs/INDEPENDENT_REVIEW.md), 이후 교정 방법은 [복원 문서](RECONSTRUCTION.md)에 있다. 작업 폴더의 `git log --oneline --reverse`에서 아래 커밋을 확인할 수 있다. 전달용 ZIP에는 Git 이력과 계정 설정, 중간 작업 폴더를 포함하지 않았다.

| 작업 | 커밋 | 확인할 결과 |
|---|---|---|
| 환경·두 동 원형 | `e7b6cff`, `60dcad5` | [01 골목](docs/iterations/01/street.png) |
| 사료·사진과 두 번째 조명 | `bf3c85f`, `6513cf7` | [02 골목](docs/iterations/02/street.png) |
| 7개 묶음·49개 길과 당시 물가 | `54e9b32`, `7190d83` | [도식 근거](docs/PLAN.md), [사료](SOURCES.md) |
| 접촉 음영·거리별 상세도·전체 단지 확장 | `0a69f57`, `321b828` | [03](docs/iterations/03/street.png), [04](docs/iterations/04/street.png) |
| 지평선·한국어 전시·터치 | `50217a8`, `9a8f9ac`, `cce8c83` | [초기 단지](docs/iterations/qa02/aerial.png) |
| 주변 공간·원도 맞춤·시대 단서 | `a7be6a8`, `324ebd5` | [인접지](docs/iterations/qa04/area.png) |
| 64샘플 비교·분양 공고·패널 복귀 | `74498c6`, `54cb24e` | [05 기준 렌더](docs/iterations/05/cycles.png), [웹](docs/screenshots/pilot-1920.png) |
| 해설·정원·조감도·도식 읽기 | `d684bb2`, `93928ed`, `2b15299` | [상가 해설](docs/screenshots/guide.png), [위치 읽기](docs/screenshots/ledger.png) |
| 거리 소품과 사진 시선·교차로 | `3a1f4d6`, `317719f` | [연탄점](docs/screenshots/objects/coal.png), [도로 경계](docs/iterations/qa12/curbs.jpg) |
| 소형 화면·실행본·복구 | `ae0299e`, `5583554` | [작은 화면](docs/iterations/qa13/sizes-after.json), [클린 빌드](docs/bench/final-clean.txt) |
| 일반 URL과 세 차례 성능·연결 대장 | `95dd704`, `b783cdb` | [세 번의 통계](docs/bench/summary.json), [연결 대장](docs/EVIDENCE.md) |

## 실행과 전달 검사

2026-12-26 05:09 UTC

- [x] `b9daf92` 시점의 내보내기 444개 파일을 작업 폴더와 대조해 통과했다. 이어 최종 영상과 검사 기록을 추가했다.
- [x] 설치 없이 실행할 수 있는 로컬 ZIP을 따로 풀어 `npm run test:e2e -- --config scripts/playwright-player.config.mjs`로 전체 15개를 다시 통과했다. [7.4분 실행 로그](docs/bench/e2e-player.txt)
- [x] `node scripts/reel.mjs render 1280 20`으로 조감도와 다섯 보행 구간을 촬영했다. `python3 scripts/check-reel.py docs/walk.mp4`로 520개 프레임과 카메라 경로 검증을 마쳤다. [영상](docs/walk.mp4) · [검사](docs/bench/reel-validation.json)
- 작업을 이어 갈 때는 `npm ci`, `npm run validate`, `npm run dev` 순으로 소스를 시작한다. 전시장만 보려면 실행용 ZIP을 풀고 `node scripts/serve.mjs`로 연다. `docs/bench`에서 사진첩·실행·성능·영상 검사를 확인할 수 있다.
- 다음 연구 과제는 고해상도 원표 독립 검독, 1975년 개별 번호와 구간별 배치 교정, 입주 전 입면 자료 확보다. 다음 실기 검사는 하드웨어 GPU와 실제 휴대전화에서 이동 중 세부 표현을 비교하는 일이다. 원격 저장소나 배포 환경은 사용하지 않았다.

- [x] `python3 scripts/check-delivery.py --zip /workspace/TimeMachineSeoul-web.zip --live --album /workspace/TimeMachineSeoul-gallery.html` 검사를 통과했다. 49개 응답과 원본 빌드, 사진첩 19장과 원본 PNG를 각각 바이트 단위로 대조했다. [최종 대조 기록](docs/bench/delivery.txt)
- 마지막 커밋을 `git archive --format=zip --prefix=TimeMachineSeoul/ -o /workspace/TimeMachineSeoul-source.zip HEAD`로 묶고 `python3 scripts/check-source.py /workspace/TimeMachineSeoul-source.zip`으로 검증한다. 외부에 둔 네 파일의 무결성은 `/workspace`에서 `sha256sum --check TimeMachineSeoul-SHA256.txt`로 확인할 수 있다.

## 잠실섬과 물길의 변화 · 2026-12-31

### 04:45 UTC · 시작점과 자료 판정

- 첨부 지시서와 두 부록을 읽고 로컬 work와 원격 main의 HEAD가 `9c88511`로 같은 것을 확인했다. 미커밋 변경과 별도 AGENTS.md는 없었다. 원격 쓰기·기관 신청·배포 없이 진행한다. 기존 GPU 준비 작업은 별도 과제다. 이번 비교는 CPU에서 충분하므로 RunPod, 베이크, 영상 생성을 사용하지 않는다.
- Node 24.22.3, npm 11.19.1, 설치된 의존성으로 변경 전 `node scripts/evidence-index.mjs`, `npm run data:check`, `npm run validate` 성공. 210항목·34자료·24계열, 오류 주입 14개 식별, 50개 테스트 통과. `data/plan.json` SHA-256은 `dc9799e840df967bffcca9a4071f8e4bf0701b764e76d819f306d77ff310c473`이다. 판독 격자나 변환은 고치지 않는다.
- 1969년 광역도와 축소 항공사진, 1971년 4월 두 기관 공사 사진, 1974년 비교판 80쪽과 기본계획 조감도, 1975년 발췌도까지 화면으로 확인했다. 1972년 목록 03~26과 22·25 상세 서지는 원판 판독과 분리한다. FI83983과 BB0281800에서 측량점과 기준면을 얻지 못했다. 사진 → 광역 → 단지를 잇는 정합은 보류한다.
- 1970~74년에는 별도 무단위 광역 모형, 1973년에는 1972년 도형을 명시적으로 재사용한다. 1974년 계획은 현황과 분리한다. 기본 전시와 기존 연도 순서는 유지한다.

### 04:59 UTC · 물길 모형과 1차 화면 검토

- 후보 22건을 ID 기준으로 신규 등록했다. 자체 16계열이다. 같은 URL의 다른 도판 두 쌍을 보존했다. 추가로 지명과 교량 해설 두 건을 대조했다. 대장 생성과 부록 원문 재검사, `npm run data:check`, 지형 검사 8건 통과. 58자료·41계열·260항목이다.
- `river-history.json`의 사건과 지형은 좌표가 없다. `river-display.json`의 표시 도형은 연출이다. 5개 지형을 6개 시점에서 공유한다. 자료가 부족한 1973년은 1972년 도형을 유지한다. WebGL2와 Canvas 2D가 같은 셀 분류와 표면을 쓴다. 화면을 바꿔도 카메라를 다시 만들지 않는다.
- Chromium 첫 검토에서 데스크톱의 물막이 틈과 모바일의 잔류 수면이 표지에 가려지고, 성내천 글자와 확대 버튼이 겹쳤다. 성토 표면에 줄무늬가 강하고 둑이 원통처럼 보였다. 수정 전 캡처는 `.work/river`에 보존했다. 다음은 표지 위치, 높이, 채색 조정과 회귀 검사다.

### 05:04 UTC · 2차 화면 검토

- 조감도와 사선에서 카메라를 공유하고 연도에 맞춰 수면과 도형만 바꾼다. 점선은 별도 SVG다. 화면이 좁아지면 지형 이름의 우선순위를 두고 겹치는 표지를 감춘다. 전체 목록 선택은 유지한다.
- 물막이와 잔류 수면을 가리던 표지를 위로 옮겼다. 표지 표시 버튼과 선택 지형 확대 기능을 넣었다. 산지와 둑의 높이를 줄이고 성토지의 반복 줄무늬를 완화했다. 나무 인스턴스를 화면 전체에 분산했다. `.work/river/v2`의 비교 화면으로 확인했다.
- `npm run test:e2e -- museum`으로 기존 15건이 모두 통과했다. 기존 삼각형 수와 조명, 도보 입력을 바꾸지 않았다. Chromium은 SwiftShader를 사용하도록 지정했다.

### 05:11 UTC · 첫 통합 검사와 수정

- 첫 통합 실행의 새 데스크톱 비교와 WebGL 2 차단 검사가 통과했다. 모바일은 신천강 표지에서 시작한 드래그에서 실패했다. 표지의 포인터 캡처를 유지하고 이동 거리에 따라 선택과 끌기를 구분했다. 표지 중앙에서 끌고 다시 탭하는 회귀 검사로 390×844, 360×740 및 844×390 전환까지 재검사해 통과했다.
- 탄천과 성내천을 신천강과 구분해 선택할 수 있도록 조사 기록 2건과 표시 도형 2건을 추가했다. 후보와 관련 자료는 사료실에서 ‘물길’로 묶고 ID와 계열 검색을 연결했다. 모래톱·성토지·공사로 표지를 실제 해당 분류의 셀에 맞췄다. 물막이 전 표지만은 열려 있는 물의 틈을 가리킨다.
- 검토 경로는 `node scripts/river-records.mjs`, `node scripts/evidence-index.mjs --write`, `npm run data:check`, `npm run validate` 순서다. 264항목·58자료·41계열과 단위 검사 58건을 확인했다. 한글 글꼴 부분집합도 새로 생성했다. 다음은 수정 후 전체 브라우저 검사와 묶음 검증이다.

### 05:24 UTC · 최종 상태와 재개 방법

- 원격에 쓰지 않고 `work`에 저장했다. `c8cdf11`은 사료·지형 분리와 대장, `5aba67e`는 전시·회귀 검사, `8dc1850`은 연도별 비교 HTML과 캡처다. UI와 문서의 시작점은 [README](README.md)와 [물길 조사](docs/RIVER.md)다.
- 마지막 전체 검사 `RIVER_CAPTURE=1 npm run test:e2e`는 18건 전부 통과했다. `node scripts/evidence-index.mjs`, `npm run data:check`, `npm run validate`, `npm run build`도 성공했다. [검증 상세와 한계](QA.md#잠실섬과-물길의-변화)를 참고한다.
- Chromium SwiftShader에서 표지를 끄고 같은 카메라로 찍은 1972년과 1973년 지형이 바이트 단위로 일치했다. 물막이 확대 전후, 1974년 계획 토글, 모바일, 2D, 배치도 비교를 포함한 캡처와 검토 HTML은 `docs/river/`에 있다. [입구](docs/river/entry.jpg)에서 시간 여행의 물길 카드를 선택한다.
- `/workspace/TimeMachineSeoul-River-web.zip`을 새 폴더에 풀어 `node scripts/serve.mjs`로 두 번 진입한 뒤 1975년 복귀까지 확인했다. `/workspace/TimeMachineSeoul-River.html`은 비교 전용 파일이다. 마지막 커밋에서 `git archive --format=zip --prefix=TimeMachineSeoul/ -o /workspace/TimeMachineSeoul-River-source.zip HEAD`와 `python3 scripts/check-source.py /workspace/TimeMachineSeoul-River-source.zip`으로 소스 묶음을 재생성·확인한다. 기존 배포와 별도다.
- 다음 작업은 1972년 항공사진 03~26의 색인도와 원판, FI83983 및 BB0281800의 현황도와 표고 기준, 1973년 독립 촬영 자료, 1974년 비교판의 원영상 순으로 조사한다. 이용 가능 범위와 검증점을 확보하기 전까지 중첩·거리·면적·수심과 동별 판정은 보류한다. 기관 신청이나 결제, 원격 푸시·PR·배포는 하지 않았다.

## 3단지 지리좌표 비교

2026-12-31 UTC, 로컬 `work`에서 `7390b1a`를 기준으로 시작했다. 배포된 전시와 작업본은 구별한다.

1. 서울기록원, 1969년 항공사진 기사와 가로망도 판독 기록, FI83983, 1972년 CORONA 연구보고서, 옛 주민 취재 기사를 대조했다. 원판·신구 대조도·수애선 측량값이 없어 실측 경계 공개를 보류했다. 미국 육군 지도 뚝섬 도엽 6626 IV도 판본과 원도를 확보하지 못했다. 영상을 보관하거나 기관에 발급을 신청하지 않았다.
2. [고정 OSM 발췌](data/site-osm.json)에서 현대 도로와 주거지, 석촌호수 등의 경위도를 확보했다. 기존 도식과 도로 4쌍을 가정해 아핀 변환을 풀었다. 적합에 쓰지 않은 2쌍의 차이가 182m와 137m였다. 외부 검산과 별도로 적합점 하나씩을 제외하는 민감도 검사를 추가했다. 도식의 개별 건물 좌표와 과거 물가의 오차는 아직 확정할 수 없다.
3. 기존 광역 지형과 1975년 도식을 각각 유지했다. 지명 기록과 현대의 선택 지점을 연결한 두 가설을 별도로 관리한다. 1969–70의 빗금은 두 선의 차이이고, 매립기에는 공사 전 참고선만 표시한다. 경로 A가 서쪽 옛 마을 기록과 맞지 않는 점도 설명한다. [근거·한계와 다음 조사](docs/SITE.md)에 식과 출처를 기록했다.
4. 지도에서 지점을 고르고, 시기를 전환하고, 조감도 위에 겹치거나 3D로 돌아갈 수 있다. 실제 전시는 Three.js 정사영을, 오프라인 HTML은 같은 모형의 고정 조감도를 사용한다. GeoJSON은 선택한 위치를 저장하지 않는다. [대장](docs/EVIDENCE.md)은 269항목·61자료·44계열이다. 기존 71동·3,280가구, 시설 9개, 확정 개별 번호 0개를 유지했다.
5. 세로 화면의 선택 결과, 사선 글자와 지면 기준, 첫 화면의 검은 영역을 수정했다. 추가 진입 버튼으로 모바일 사진이 아래로 밀려 사진 시기에는 버튼을 본문 뒤로 옮겼다. [검증 기록](QA.md#3단지-지리좌표-비교)에 관찰과 재실행 결과를 남긴다.

**재개 지점** · 구현과 검사는 로컬 커밋 `c35d78e`에 저장했다. `node scripts/river-records.mjs`, `node scripts/evidence-index.mjs`, `npm run validate`, 기본·하위 경로 빌드가 성공했다. 첫 전체 E2E는 20/21 통과, 사진 영역 수정 후 해당 검사와 인접한 지도·사진 검사 5/5가 통과했다. 마지막 실행본 검증에서 임시 폴더의 ZIP을 열어 정적 파일 56개를 대조했다. 독립 HTML과 GeoJSON은 다음과 같이 다시 만들 수 있다.

```sh
npm run build
python3 scripts/package-local.py ../TimeMachineSeoul-GIS-web.zip
node scripts/site-viewer.mjs ../TimeMachineSeoul-GIS.html
node scripts/test-site-viewer.mjs ../TimeMachineSeoul-GIS.html ../TimeMachineSeoul-GIS.geojson
/usr/bin/python3 scripts/check-site-gdal.py ../TimeMachineSeoul-GIS.geojson
```

마지막 명령은 GDAL Python 환경이 있을 때만 사용한다. 다음 우선순위는 [1971년 4월 이전 항공사진의 촬영기록과 표정 정보, FI83983·SR217](docs/SITE.md#다음-단계)을 통한 실제 양안 판독이다. 기준점 변화에 민감하므로 새 자료가 오면 별도 비교점 검사가 먼저다. 현재 자료만으로 동별 과거 수면 판정을 생성하지 않는다. GitHub 원격 변경·배포와 유료 작업은 하지 않았다.
