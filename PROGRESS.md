# TimeMachineSeoul 작업 기록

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
