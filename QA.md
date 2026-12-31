# 검증 기록

최신 검사는 [3단지 지리좌표 비교](#3단지-지리좌표-비교)에서 확인한다.

2026년 12월 31일 추가 전시 검사는 [잠실섬과 물길의 변화](#잠실섬과-물길의-변화)에서 확인한다. 앞선 단지 검사 기록은 각 버전의 결과다.

**빠르게 확인할 항목** · [깨끗한 설치](docs/bench/final-clean.txt) · [브라우저 통합 15건](docs/bench/e2e.txt) · [화면 크기 63건](docs/bench/sizes.json) · [일반 접속과 복구](docs/bench/player.json) · [세 번의 성능 측정](#프로덕션-속도와-측정-한계) · [단독 실행본의 대표 화면](docs/screenshots) · [제작 전후 같은 구도 비교](docs/visual.html)

이 문서는 시험 구간부터 시간순으로 작성했다. 앞부분의 오류와 초기 버전의 수치는 당시의 결과다. 마지막 프로덕션 수치와 복구 검증은 하단에 있다. 모든 이미지가 전시 화면 또는 직접 만든 렌더다. 전시 화면에 보이는 서울경관기록화 사진 5개는 [연도별 제공 기관과 이용 조건](SOURCES.md)에 따라 표기했다. 지도 정합 실험에 등장하는 별도 도판은 직접 그린 시험용 도형이다.

## 골목 원형 01 · 01:23 UTC

시스템 Chromium 156.0.8078.79, Linux, CPU SwiftShader, 1440×810, DPR 1, High. 시선 높이 1.60m. 2동의 형상만 생성한 단계다. `node scripts/slice.mjs 01 front rear` 실행. 오류 0건. 첫 동기식 픽셀 확인까지 약 12.1초. 다음 시점 2.92·2.56초. 정지 이미지 품질을 이동 중 그대로 유지하기에는 느리다.

- [골목](docs/iterations/01/street.png) · [발코니](docs/iterations/01/front.png) · [출입구](docs/iterations/01/rear.png) · [원자료](docs/iterations/01/stats.json)
- 5개 층과 철제 난간의 깊이, 판상동 전면·후면 차이를 확인했다. 1996년 사진보다 창이 균일하고 벽과 땅의 접점이 평평하다. 나무 아래 풀의 모양이 일정하며 보도 양옆에 듬성듬성 뜬 것처럼 보인다. 구름이 지나치게 흐리다.
- 다음 검증은 접촉 음영, 지표 재료, 창호 깊이, 보도 접근로, 고정 시점의 톤매핑을 비교한다. 움직임 중에는 별도 부하 측정이 필요하다.

## 골목 원형 02 · 01:29 UTC

[ACES](docs/iterations/02/street.png) · [AgX](docs/iterations/02/agx.png) · [뒤쪽 출입구](docs/iterations/02/rear.png) · [Cycles](docs/iterations/02/cycles.png) · [측정](docs/iterations/02/stats.json)

두 번째 검증에서는 태양을 길 건너편으로 옮기고, 주변광을 낮추고, 창 안쪽에 부분적인 직물 음영을 넣었다. 식재 수형과 간격, 흙의 밝기와 녹지 섞임을 수정했다. 계단에서 보도로 통하는 경로, 배수구, 이음매, 건물 바닥의 접촉 음영을 추가했다. ACES 154,412 삼각형, 27회 호출, 첫 픽셀 11.02초. 01과 크기·시점이 같다. 광원이 바뀌어 단순 속도 비교에는 한계가 있다. AgX는 이 장면에서 그늘과 벽의 차이가 약해 기본은 ACES를 유지했다.

Cycles는 시스템 Blender 4.3의 디노이즈 미지원으로 환경에 있던 Blender 4.5.18 LTS의 bpy 모듈을 사용했다. 01은 960×540, 8샘플 약 22초이며 식재 텍스처가 먼저 갱신됐다. [01 기준](docs/iterations/01/cycles.png)과 01 웹은 식재 모양이 일부 다르다. 02는 같은 생성물로 10샘플 약 25초. 두 렌더러의 수직 화각 57도, 눈높이 1.60m, 로컬 좌표 (−237, −215), 시선각 1.22, 고도각 0.19 rad. 실시간 화면은 아직 발코니 하부와 창틀이 밝고, 아스팔트 중심의 반복 무늬와 골목의 빈 끝이 보인다. 풀은 01보다 자연스럽지만 가늘고 드물다. Cycles에는 웹 전용 커튼 셰이더를 쓰지 않았다.

## 골목 원형 03 · 01:35 UTC

[고화질](docs/iterations/03/street.png) · [균일 주변광 대조군](docs/iterations/03/flat.png) · [발코니](docs/iterations/03/front.png) · [출입구](docs/iterations/03/rear.png) · [Cycles](docs/iterations/03/cycles.png) · [측정](docs/iterations/03/stats.json)

Blender 4.5.18 CPU에서 885부품×6면에 AO 및 확산 간접광만 14샘플로 베이크했다. 계산 약 44초. 미세 재질의 AO는 표면 요철에만 적용하고, 모듈 베이크는 주변광 기여를 대체하는 계수로 썼다. 동적 태양광을 더 구워 넣지 않았다. 고정 시점에서 이 계수만 끈 장면과 비교해 평균 채널 차이 4.371/255, 어느 한 채널이 12를 초과한 픽셀은 12.87%다. 창과 층간 슬래브 아래, 저층에 분포한다. 간접광을 따로 분리한 광도 측정은 아니다.

가상 철책, 처지는 전선과 전봇대, 풀 크기 변화를 추가했다. ACES 고화질 29호출, 삼각형 166,370개, 첫 읽기 12.16초, 다음 시선 2.95~3.56초로 여전히 느리다. 같은 구도의 960×540 Cycles와 웹을 면적 보간으로 맞춰 비교한 RGB 절대차 평균은 01 29.06, 02 22.01, 03 18.77/255였다. 조명과 화면 구성의 점검 지표이며 사진과의 유사도나 고증 등급은 아니다. 웹의 그림자가 아직 계단처럼 보이고 전선의 가장자리가 떨린다. 화면 끝이 비어 있어 거리감이 부족하다.

## 골목 원형 04와 전체 단지 1차 점검 · 01:40~01:54 UTC

[Three.js 정지](docs/iterations/04/street.png) · [이동](docs/iterations/04/moving.png) · [해질녘](docs/iterations/04/dusk.png) · [CPU Cycles 1920×1080](docs/screenshots/cycles-1920.png) · [참조 설정](docs/screenshots/cycles-1920.json) · [웹 측정](docs/iterations/04/stats.json)

세 번째 개선에서 하늘과 지평선, 창 색, 원경 입면과 식재를 수정했다. 원거리 벽면은 자체 모형의 Cycles 정사영 네 장을 활용하고 굴뚝, 옥상 계단실과 중간 거리 발코니에는 기하를 남겼다. 동일한 카메라와 낮 조명에 대해 04 웹은 30회 호출, 172,160개 삼각형, 첫 픽셀 10.06초다. 움직임 전환은 19회 호출, 22,188개 삼각형, 같은 1440×810에서 첫 동기 확인 791ms다. 1920×1080 참조는 Blender 4.5.18 LTS에서 42샘플로 250.022초가 걸렸다. 두 결과는 원형 2동이며 전체 단지 실행 비용은 따로 측정한다.

02의 front와 rear는 앞서 선택한 AgX를 유지했다. 02의 기본 거리와 agx, 01·03·04의 기본 거리는 각각 의도한 설정이다. 이후 각 프리셋에서 카메라와 톤매핑, 조명을 초기화하도록 변경했다.

전체 단지 1차에서는 조감도 9개와 보행 경로 5개를 비교했다. 1440×824, Balanced, Chromium 156, 로컬 개발 서버. 최초 7.65초. 26,804개 삼각형, 62회 호출. 전체를 내려다볼 때 원근 안개가 지나치게 진했고 먼 지평선과 지면이 분리돼 보였다. 전체 장면의 첫 보행 지점에서 차도 중앙의 재질을 재검토하고, 식재의 명도와 상점 상세 모형의 비용을 개선한다. 점포 상자 오른쪽의 충돌 누락, 근접 조감도에서 시점이 지붕으로 들어갈 가능성을 수정했다. 연탄과 쌀가마는 일반 규격 자료와 비교해 크기를 조정했다.

## 단지 화면 01·02 · 02:09~02:13 UTC

- [최초 데스크톱](docs/iterations/qa01/aerial.png), [최초 모바일](docs/iterations/qa01/mobile-aerial.png). 지평선의 경계는 파노라마 아래와 지표 안개의 색을 맞추어 없앴다. 안개 시작·끝을 시점 높이에 따라 바꿔 전체 보기에서도 단지를 확인할 수 있다. 긴 변이 2,800m인 거대한 단일 지면을 122m 단위로 나눠 보행로 포장 위에서 잔디가 보이는 현상을 해소했다.
- [02 캡처 19장](docs/iterations/qa02), [카메라·호출 수](docs/iterations/qa02/captures.json), [초기 성능 측정](docs/iterations/qa02/performance.json). 첫 화면은 1440×900과 390×844에서 한국어 헤더, 탐방 도구와 배치도가 겹치지 않았다. [1996년 비교](docs/iterations/qa02/compare.png)는 사진과 눈높이 차이가 크다. [모바일 비교](docs/iterations/qa02/mobile-compare.png)에서는 비교 버튼을 누른 스크롤 위치가 그대로 남고 조이스틱이 위쪽 시야를 가린다. [조감도](docs/iterations/qa02/aerial.png)의 옥상 돌출부가 반복적이고 원경에 안개 띠가 남는다.
- Chromium 156, ANGLE Vulkan SwiftShader, Linux x86-64, Xeon Platinum 8573C, CPU 할당량 4코어, 16 GiB. 실제 휴대폰이 아닌 Chromium의 터치 기기 에뮬레이션. 개발 모드 DPR 1. 페이지 탐색부터 최초 GL 픽셀 읽기까지 데스크톱 4.79초, 모바일 3.46초다. 첫 화면에서 수집한 전송 본문은 개발용 모듈 등 포함 11,245,096바이트였다.
- 3초 회전과 4초 및 3.5초의 두 번의 W 입력 동안 관측한 프레임수 ÷ 경과 시간은 데스크톱 7.29 / 7.50 / 11.25 fps, 모바일 24.66 / 20.98 / 12.47 fps다. 자동 입력은 두 화면 모두 키보드다. requestAnimationFrame에서 확인하는 그리기 빈도이므로 디스플레이의 실제 제시율과 차이가 날 수 있다. 데스크톱 보행 전환과 안정화까지 2.84초. 기준 측정에서 Low는 하드웨어 안티앨리어싱을 쓰지 않고 있다.
- 다음에는 지붕, 점포와 카메라를 개선하고, 움직일 때의 가벼운 폴리곤과 정지 직후의 전환을 따로 조정한다. 동일한 입력 시나리오로 다시 측정한다.

## 단지 화면 03 · 02:14~02:30 UTC

- [19개 화면](docs/iterations/qa03) · [사진 비교](docs/iterations/qa03/compare.png) · [모바일 대조](docs/iterations/qa03/mobile-compare.png) · [상점](docs/iterations/qa03/shops.png). 1996년 골목은 양쪽 측벽과 길을 눈높이보다 높은 위치에서 맞췄다. 사진마다 눈과 주시점을 별도 데이터로 두었다. 카메라 보정값이 없어 방향과 높이는 추정이다. 비교 버튼을 누르면 자료를 처음으로 스크롤하고 모바일 조이스틱을 숨겼다. 세로 화면 상가 간판도 잘리지 않는다.
- 조감도에 3D 계단실과 통기구를 분리하고 대규모로 반복되는 난간의 수와 원거리 지붕을 조정했다. 넓게 볼 때와 움직일 때는 전선·시설·식재를 단순화했다. 화단과 보도의 깜박임을 줄이기 위해 보행 때 근경 지면의 유효 범위를 줄였다. 정지한 조감도에서 옥상 가장자리에 흰 점이 남아 마지막에는 데스크톱 하드웨어 MSAA를 다시 켰다.
- [호출 수 절감 후](docs/bench/low-draws.json)와 [MSAA 적용 후](docs/bench/desktop-aa.json)의 초기 비용은 4.17초와 4.20초였다. 03 최종 설정의 회전·전진·재전진은 11.91 / 16.16 / 16.73 fps다. 움직일 때는 360×207 화소로 줄여도 가는 선이 흔들린다. 보행 정지 시 1440×826, 첫 정지까지 2.76초, 전진을 놓은 뒤 1.61초 걸렸다. 성능 측정 중에는 같은 CPU의 렌더 작업을 겹치지 않았다.
- Playwright 프로덕션 1차 실행은 6/7이었다. 사진 확대창을 닫은 뒤 이미지가 숨은 대화상자에 남아 이후 선택자가 중복됐다. 대화상자를 닫을 때 내용을 정리해 사진 전용 재검사 1/1, 전체 재검사 **7/7**을 1.3분에 통과했다. WebGL 미지원 시험은 컨텍스트 생성을 의도적으로 실패시키므로 이 때만 Three.js 오류를 기대한다. 사용자 권한 파일 대조는 원본을 복제하지 않고 브라우저에서 만든 단색 시험 이미지를 사용했다. 실제 도판 오차를 잰 결과로 해석할 수 없다.
- TypeScript, 단위 검사 22건과 좌표 검산 12개 오류 주입이 통과했다. `vite preview` 명령 종료 시 프로세스가 정리되지 않던 환경 문제는 Playwright에서 Vite의 preview 함수를 직접 호출하고 종료 신호를 처리하는 전용 서버로 해결했다.

## 단지 화면 04 · 02:30~02:52 UTC

[조감도](docs/iterations/qa04/aerial.png) · [건물 사이](docs/iterations/qa04/walk.png) · [가게](docs/iterations/qa04/shops.png) · [모바일](docs/iterations/qa04/mobile-walk.png) · [인접지](docs/iterations/qa04/area.png) · [휴대폰 인접지](docs/iterations/qa04/mobile-area.png) · [전체 측정](docs/iterations/qa04/performance.json)

- 카메라 높이에 따라 하늘과 원경의 대기색을 맞췄다. 전선 구간을 잘게 나눠 먼 쪽의 작은 부품을 생략하고 가벼운 경사 모서리와 유리 반사 근사를 넣었다. 균형 보행 정지 화면은 423,626개 삼각형·113회 호출에서 284,318개·90회로 줄었다. 이동 중에도 가게 앞에 쌀가마와 연탄을 남겼다.
- 동일한 시점의 연속 렌더가 걸린 시간을 `node scripts/trace.mjs`로 별도 비교했다. [4표본](docs/bench/motion-msaa.json)과 [미사용](docs/bench/motion-noaa.json)에서 480px 폭의 보행은 프레임당 74.19ms와 62.34ms였다. 선명도를 고려해 데스크톱 MSAA를 유지했다. [시야 검사와 원거리 세부 단순화 후](docs/bench/motion-culling.json) 같은 폭에서 59.89ms, 보행 모형의 삼각형 수는 21,036개에서 12,614개가 됐다. GPU 읽기를 배치 마지막에만 수행한 격리 진단이므로 전체 화면 실측과는 구별한다.
- 각 탐방로의 처음·중간·끝에서 가려졌다고 판정한 동을 찾아 직접 선분과 사각형의 교차를 검사했다. 경계 단위 검사의 최초 기대각이 약 0.5°만큼 안쪽이었다. 실제 가려지는 시야를 다시 계산하고 경계 안과 밖을 각각 검사했다. 26건 모두 통과했다.
- 화면에서 1~4단지 보기로 넓히면 3단지만 입체이고 나머지는 추정 경계선이다. 2단지 표지가 학교 후보 영역과 닿아 표지를 아래로 옮겼다. 1996년 가구 수를 누르면 양쪽 도식에 같은 선택이 반영된다. 1975년 계획 때의 수치와 구분했다. 이전 비교 후 사진을 넘기면 측정값이 아닌 예시 카메라도 바뀐다. 카메라를 직접 돌릴 때 해당 렌즈를 유지한다.
- [넓은 렌더 버퍼 시험](docs/bench/larger-buffer.json)에서 소프트웨어 데스크톱 보행이 10.98 / 13.69 fps였다. 이후 QA04 측정에서 초기 GL 5.97 / 3.27초, 데스크톱 회전·전진·재전진은 9.01 / 11.54 / 10.08 fps, 모바일은 23.57 / 21.25 / 15.09 fps였다. 단순화를 적용한 뒤에도 실제 속도가 일정하지 않다. 다음에는 연속 입력 중 속도에 맞게 해상도를 조절한다. 프로덕션 Chromium 7개 시나리오는 모두 통과했다.

## 단지 화면 05 · 02:52~03:15 UTC

- **공간 대조**. 도판 파일의 가로세로 크기를 정규화하고 직접 찍은 기준점 3개로 이동·회전·균일 확대율을 적합한다. 네 번째 점은 계산에서 빼고 잔차만 표시한다. 계산이 불가능한 퇴화 입력, 오차 검산을 포함한 단위 검사 4개를 통과했다. Chromium에서 자체 시험판을 (14, −7)m만큼 옮긴 가상 입력에 대해 반대 이동, 원점 복귀, 파일 해제를 검사했다. `npm run test:e2e -- --grep "배치도|시간 여행"`은 두 시나리오를 약 27.5초에 통과했다. 원도 복제와 실측 대조는 수행하지 않았다.
- **사진 시점**. 독립 검토에서 벗어났던 큰길의 첫 측벽과 349동 비교용 벽을 다시 겨눴다. 투영 중심과 해당 측벽의 화면 가로 범위를 자동 검사한다. 골목의 시선도 뒤로 물렸다. 조감도 바닥과 입체 도로 사이 54~76m를 서서히 전환했다. 조정 전 골목 화면 x 436~472의 경계 전후 세 줄씩 RGB 중앙값이 (132, 125, 111)에서 (91, 83, 67)로 변했으나 같은 카메라에서 조정 뒤에는 (134, 127, 113)과 (133, 126, 112)였다. 모든 구간이 이만큼 가까운 것은 아니다.
- **세부 확대**. [발코니](docs/iterations/qa05/detail-balcony.png)에서 화분이 화면 오른쪽에 치우쳤고 [통기구](docs/iterations/qa05/detail-stack.png)는 지붕 중앙을 비추었다. [큰길](docs/iterations/qa05/detail-road.png)에는 가까운 쪽 분리대가 없었다. 시점을 조정하고 도로 좌표에 차선의 시작점을 고정했다. 촬영 시기별 세부 8개를 1440×900, 안테나와 화분은 390×844에서도 두 번 캡처했다. 사진의 주석은 JPG 밖의 별도 레이어다. 좁은 화면에서는 확대 해설로 스크롤할 때 원 사진이 가려져 단서를 선택한 동안 사진과 출처를 옆으로 나눴다.
- **새 검증**. 1996년 사진 좌표 8개, 3D 초점과 선택표시, 1975년으로 돌아갈 때의 임시 모형 제거, 20m 경로에서 멈춤·재개·점포 앞 도착·다시 걷기를 실제 Chromium에서 확인했다. `npm run test:e2e -- --grep "사진 속 단서|탐방 코스"` 2/2 통과. `npm run validate` 33건과 자료 무결성 검사 통과.
- **거리의 재질과 성능**. [두 동 05](docs/iterations/05/street.png)에서 창 하나에 커튼이 두 종류로 잘리던 문제를 창별 난수로 수정했다. 맞은편 열을 단순화한 유리 반사와 지붕 세부를 추가해도 기존 베이크 타일 885개가 유지된다. [개발용 화면의 적응 제어 시험](docs/bench/adaptive.json)은 첫 GL 5.98초, 회전 8.43 fps, 전진 14.21 / 15.54 fps다. 입력 중 축소 화면의 선명도와 멈춘 직후 정밀 화면으로 넘어가는 지연은 별도로 본다.

## 단지 화면 06 · 03:15~03:29 UTC

- **같은 골목의 렌더 대조**. [WebGL 05](docs/iterations/05/street.png)는 1440×810, 175,566 삼각형, 드로 30회다. [CPU 경로 추적](docs/iterations/05/cycles.png)은 Blender 4.5.18 LTS, 1920×1080, 64 samples, OIDN, 372.611초다. 두 장면 모두 1.60m, 수직 57°, 같은 방향으로 바라본다. 나무와 풀을 포함한 식재 1,393개와 기본 부품 7,713개를 사용했다. 크기를 맞춘 두 이미지의 8비트 RGB 절대차 평균은 19.434다. 조명·셰이더·유리 반사와 식재의 단순화에 따른 차이며 재현 정확도 수치로 해석하지 않는다.
- **층별 가격**. 1975년 9월 6일자 모집 공고를 인용한 2016년 연구의 표 4와 주 53을 확인했다. 2·3층과 5층의 주택가격 차는 346,000원이다. 모형에서 각 층 높이를 강조하고, 회전하면 강조선을 감추며 층 버튼을 누르면 예시 입면으로 돌아온다. 3단지 한 동의 거래 내역으로 표시하지 않는다. 2008년 보고서와 2000년 기사의 연월 차이도 근거 패널에 추가했다.
- **검증**. `npm run test:e2e -- --grep "층별 가격|배치도"` 2/2 통과(27.3초). `node scripts/learning.mjs learn02` 개발용 화면에서 도식 위 가상 4점 맞춤과 파일 삭제, 층 전환, 가격 해설을 1440×900과 390×844에서 확인했다. 3점 RMS와 독립된 4번째 점 차이가 모두 0.0m로 표시됐다. 데스크톱은 오른쪽 61%에 시험판, 모바일은 정밀 맞춤 중에만 전면판을 쓴다. 음의 0도 표기를 수정했다. 최신 `npm run validate`는 34건과 12개 좌표 오류 주입 검사를 통과했다.
- **첫 장면**. 초기 3D 계산 중 같은 시점과 비율에 맞춘 자체 렌더를 먼저 보인다. 첫 그림이 보이는 시각과 3D 입력이 가능한 시각은 별도로 측정한다.

## 단지 화면 07 · 03:29~03:34 UTC

- **실패 재현 후 수정**. 독립 검수 의견으로 추가한 `npm run test:e2e -- --grep "장소 기록에서|수평 회전"`이 수정 전 두 건 모두 실패했다. 공고에서 돌아갈 수 없었고 수평으로 5px 끌자 공고의 카메라가 3.255m, 측벽 2.332m, 통기구 0.149m, 옥상 0.630m 상승했다. 회전의 최소각과 건물 근처에서 높이를 올리는 구간을 보정했다. 방문 이력에 선택한 동, 자세, 코스와 스크롤을 저장했다. 같은 검사를 다시 실행해 2/2 통과(47.4초). 사진 8점과 공고에서 첫 회전의 높이 변화가 모두 0.08m 미만이었다.
- **실제 입력**. 도판 맞춤 중 방향키와 WASD가 3D로 전달되지 않게 하고, Shift+Tab을 누르면 걷기 코스가 지워지던 오류를 수정했다. 해설을 열면 이동 입력을 해제한다. 사진 단서 선택 후 390×844에서 표시 원의 93% 이상과 단서 버튼이 스크롤 영역에 남고 확대 시에도 원과 설명이 보이는지 검사했다. 320×640, 640×360의 첫 화면도 수평 넘침이 없었다.
- **로딩 및 파일**. 테스트에서 로컬 HDR 요청만 보류하고 대기 중 사료실과 층별 공고를 연 뒤, 요청을 재개하면 해당 3D 장면이 표시되는 것을 확인했다. JPG·PNG·WebP 헤더를 최대 1MiB까지 읽어 2,400만 화소·12,288px·40MiB 상한을 적용했다. 대형 도판을 거절해도 이전 화면이 보존되며 닫기와 초기화 안내가 갱신된다. JPEG 메타데이터가 유난히 크거나 동적 WebP 등 형식을 판독하지 못하면 열리지 않을 수 있다.
- `npm run validate` 38/38, `npm run test:e2e -- --grep "배치도|탐방 코스|터치 회전|3D 로딩"` 4/4(57.2초).

## 단지 화면 08 · 03:35~03:44 UTC

- **장면과 해설의 연결**. [상가 앞 해설](docs/iterations/qa08/guide.png)을 누르면 원문 링크와 대본이 열린다. 1977년 지역 취재와 2004년 시장 보도를 같은 시점의 사실로 읽지 않도록 연도를 붙였다. [모바일](docs/iterations/qa08/mobile-guide.png) 390×844, 가로 640×360, 데스크톱 1440×900에서 해설과 조작 버튼의 겹침은 0개였다. 자동 걷기 중 해설 전환·기록 연결과 사료실 34건의 URL 검사도 프로덕션에서 통과했다(선택 2건, 42.3초).
- **조경**. [첫 목재 표현](docs/iterations/qa08/bench-first.png)은 좌판 아래 바닥에 사각형이 보였다. 색을 낮추고 나뭇결과 화단의 줄눈·풀을 추가해 [High 근경](docs/iterations/qa08/bench-high.png)을 확인했다. 같은 위치에서 찍었고 렌더 단계가 달라 색만 직접 비교할 수는 없다. 11개 화단 중 8곳에 벤치를 두었다. 2~4단지에 관한 회고로 발상을 얻었고 모두 체험용이다. 3단지에 실제로 몇 곳 있었는지 알 수 없다.
- **동선 재검증**. 새 화단 하나가 긴 주거동 동선을 (31.84, −185.55)m 부근에서 가로질러 단위 검사가 실패했다. 중심 z를 −186.95에서 −188.87m로 조정했다. 조경 외곽 16cm 이하 간격에서 보도·동·기둥·동선과의 거리를 검산하고, 20cm 간격으로 여섯 코스의 보행 전 구간을 확인했다. `npm run validate` 41/41. [근경 통계](docs/iterations/qa08/second.json)에서 High는 소프트웨어 환경에서 주거열에 따라 정지 화면 처리에 수 초가 들었다.

## 단지 화면 09 · 03:45~03:56 UTC

- **조감도**. 중경 발코니의 빈 난간에 세로살과 하부 가로대를 보충했다. 지면 지도 위에 도로 중심선으로 만든 연석, 이음, 계단 입구 보도를 추가했다. [보행로 처리 전과 후](docs/iterations/qa09/pavement.jpg)는 같은 카메라를 자른 것으로 위쪽이 이전 결과다. 1440×824 고정 시점에서 15회·44,190삼각형에서 17회·68,960삼각형으로 증가했다. 정지 상태에서만 자세히 그린다. 먼 지면과 산의 경계에서 인접 두 행의 색상 중앙값 차이도 RGB (4,3,4)에서 (0,0,0)으로 줄었다.
- **이동 중 실험**. `node scripts/trace.mjs quick01`은 위치를 고정하고 이동용 그래픽만 반복해 시간을 잰다. 너비 360px에서 [이전](docs/iterations/qa09/rail01.json)의 조감도 72.06ms·거리 60.97ms, [MSAA 해제](docs/iterations/qa09/single01.json)의 54.57·49.39ms, [이동 중 근경 자원 선별](docs/iterations/qa09/quick01.json)의 53.13·47.14ms를 비교했다. 데스크톱 정지 화면의 계단 현상을 줄이기 위해 MSAA는 유지했다. [개발판 실제 입력](docs/iterations/qa09/performance.json)에서 회전 12.14fps, 도보 20.69·21.31fps를 얻었다. 최종 측정은 별도다.
- **회귀 검사**. `npm run validate`의 42건 통과. 중경 전환 반경 153m로 인스턴스 수 상한을 다시 계산했다. 연석 정점과 색·이음 속성 수 및 인덱스 범위, 난간의 이동 중 숨김을 검사한다. `node scripts/capture.mjs check09 desktop`으로 [해질녘](docs/iterations/qa09/aerial-dusk.png)과 [화단 끝 해설](docs/iterations/qa09/garden.png) 등 16개 상태를 확인했다. [기록](docs/iterations/qa09/captures.json)에서 브라우저 오류가 없었다.

## 단지 화면 10 · 03:56~04:04 UTC

- **좌표와 근거**. [데스크톱](docs/iterations/qa10/ledger.png)과 [모바일](docs/iterations/qa10/mobile-ledger.png)에서 A4를 골라 1996년 사진으로 이동했다. 도식 (857,600) → 모형 (−206,−200)m, 실제 번호 미확인을 확인했다. 같은 묶음의 모형 선택과 별개로 확정된 번호만 도식에 표기한다. `npm run plan:apply`로 변환한 JSON의 변경은 없었다. `npm run validate`가 14개 오류 주입과 42개 검사를 통과했다.
- **브라우저**. `npm run test:e2e -- --grep "배치도|6개 출발"` 중 여섯 길은 통과했다. [목록 검사](docs/iterations/qa10/ledger-keyboard.jpg)에서는 프로그래밍 방식으로 항목을 선택한 뒤 초점을 기대해 실패했다. 선택기에 초점을 두고 방향키를 세 번 눌러 A1→A4로 전환하게 바꿨고, 매번 다시 만든 목록에서 초점과 항목이 유지되는 것을 확인했다. 해당 검사 재실행 1/1 통과(17.9초).
- **1920×1080 동일 구도**. `node scripts/stills.mjs pilot`. [Three.js](docs/screenshots/pilot-1920.png) 30회·175,566삼각형, [기록](docs/screenshots/pilot-1920.json) GL 오류 0, 첫 측정까지 11.335초. [Cycles 05](docs/iterations/05/cycles.png)의 좌표, 높이, 화각, 부품·식재 개수까지 일치한다. 같은 크기 RGB의 절대차 평균 19.539/255. 하늘 색과 유리·나무 음영이 달라 생기는 차이로, 역사 정확성이나 우열을 나타내지 않는다.
- **[두 렌더와 변경 단계 대조](docs/visual.html)**. 이 환경의 Chromium에서 file 스킴은 차단됐다. 개발 서버 첫 확인 중 페이지 갱신으로 검사가 중단돼, 파일 목록을 제한한 별도 로컬 서버에서 `node scripts/visual-check.mjs`를 실행했다. 이어 `node scripts/visual-check.mjs dev`도 통과했다. [1440×900](docs/screenshots/visual.png), [390×844](docs/screenshots/mobile-visual.png), 320×680에서 5단계 렌더 대조·4가지 전후 대조, 네트워크 대상, 원본 크기, 가로 넘침, 숫자, 포인터·터치·방향키와 초기화를 검사했다.

## 단지 화면 11 · 04:05~04:13 UTC

- **직접 누를 수 있는 소품**. 각 점포 앞의 쌀가마니·연탄 묶음 8개, 벤치 8개, 화단 19개에 도보 전용 선택 범위를 만들었다. 앞을 가리는 건물도 같은 광선으로 검사한다. `npm run validate`에서 자료 210건, 사료 34건·24계열, 오류 주입 14개와 단위·통합 검사 45개를 확인했다.
- **터치 결함 두 가지**. [첫 화면](docs/iterations/qa11/joystick-before.png)에서 조이스틱 경계와 이름표가 1px 겹쳤다. 간격을 13px 늘렸다. [한 번의 터치가 두 곳에 전달된 화면](docs/iterations/qa11/double-activation.png)은 이벤트를 기록해 원인을 확인했다. 캔버스의 pointerup에서 대화상자가 열리면서 같은 좌표의 후속 click이 물가 버튼에 전달됐다. 포인터 이동 판정만 pointerup에 남기고 실제 선택은 일치하는 click에서 처리하도록 바꿨다.
- **재검증**. `node scripts/items.mjs items04 mobile`로 [세로](docs/iterations/qa11/mobile-stock.png), [가로](docs/iterations/qa11/wide-stock.png)에서 주요 조작과 겹침 0건, [가마니](docs/iterations/qa11/mobile-rice.png), [연탄](docs/iterations/qa11/mobile-coal.png), [벤치](docs/iterations/qa11/mobile-bench.png) 및 화단 기록을 확인했다. `npm run test:e2e -- --grep "소품|조감도 · 드래그"` 3/3 통과(34.4초). 모바일 터치 중복 회귀와 키보드 E, 점포 선택, 생활 물가, 조감도 광선 선택을 포함한다.

## 단지 화면 12 · 04:14~04:26 UTC

- **반복 사용**. 개발 모드 800×540에서 여섯 코스, 품질 전환, 해질녘과 낮, 사진 두 단서와 초기화를 한 묶음으로 네 번 반복했다. [`resource-check.mjs` 결과](docs/iterations/qa12/resources-dev.json). 매번 첫 화면으로 돌아온 뒤 Three.js의 추적 개수는 형상 138, 텍스처 36, 프로그램 54로 같았다. 마지막 두 번은 중간 10개 상태도 각각 일치했다. WebGL 오류 0건. 점검한 자원의 개수만을 뜻하며 전체 프로세스 메모리 사용량을 추정하지 않았다.
- **1996년 사진의 방향**. `node scripts/compare.mjs stand01`에서 높은 시점과 눈높이 비교 4쌍, 도식 두 곳과 2005년 개요를 확인했다. [대로의 두 시점](docs/iterations/qa12/avenue-direction.png)은 보행 경계 밖의 시선을 평면상 약 199m 옮겨 안내한다. 나머지 3개는 모형 내 x와 z를 유지한다. 1.6m 눈높이에서 모두 수평 방향이 같고 앞쪽 10m에 걸림이 없다.
- **거리와 조감도의 교차부**. [같은 위치의 수정 전후](docs/iterations/qa12/curbs.jpg) 위쪽의 보도와 연석이 차로·중앙분리대를 덮었다. 교차하는 도로의 윤곽과 보도 띠를 구간별로 계산해 연석과 배수로, 차선을 잘랐다. [수정한 보행 시점](docs/iterations/qa12/alley-ground.png)과 `node scripts/compare.mjs stand02` 재검사 통과. 새 단위 검사에서 T자·사선·중복 교차, 가시 영역 이동, 36m 간선도로 진입부, 전체 도로망의 13,960개 연석과 다른 차로의 교차 여부를 살폈다. 이 물량은 검사용 전 구간 생성 수다. 실시간에는 근처 구간만 올린다.
- `npm run validate` 50건 통과. `node scripts/export.mjs`의 시험 구간 부품은 7,713개, 모듈의 베이크 슬롯 885개를 유지한다. `node scripts/poster.mjs`로 첫 화면을 다시 뽑았다.

## 단지 화면 13 · 04:26~04:35 UTC

- [프로덕션 통합 검사 15건](docs/iterations/qa13/e2e-before.txt)이 5분에 모두 통과했다. 이어서 `python3 scripts/package-local.py`로 묶은 전시 단독본을 별도 폴더에 풀고 `diff -qr`로 빌드 폴더를 대조한 뒤 `node scripts/serve.mjs`로 열었다.
- **화면 크기 검증**. 처음 [43개 조합](docs/iterations/qa13/sizes-before.json)에서 568×320 [상단과 나침반](docs/iterations/qa13/home-568x320-before.jpg), [도보 버튼](docs/iterations/qa13/shops-568x320-before.jpg), [배치도 옆 확대 버튼](docs/iterations/qa13/plan-568x320-before.jpg)의 경계가 겹쳤다. 320×568 [첫 장면](docs/iterations/qa13/home-320x568-before.jpg)에서는 글자 아래 여백이 포함된 직사각형이 검사에 잡혔다. 글 줄별로 검사 범위를 나누고, 가로 480px 이상 짧은 화면에서 상단을 한 줄로 줄였다. 작은 도보 화면의 조이스틱과 도구 영역은 별도 간격을 뒀다.
- [재검사에서 추가로 발견한 2건](docs/iterations/qa13/sizes-small.json)은 320×480에서 [하단 메뉴와 홈 버튼](docs/iterations/qa13/home-320x480-before.jpg)이 겹치고, 480×320에서 [눈높이 비교 창의 홈 버튼](docs/iterations/qa13/photo-480x320-before.jpg)이 가려지는 경우였다. 배치도와 사진 패널을 열었을 때와 닫았을 때 버튼 위치를 분리했다.
- **수정 후**. `node scripts/sizes.mjs widths03 small` [7종 × 4장면 = 28건](docs/iterations/qa13/sizes-after.json) 모두 통과. [가로](docs/iterations/qa13/home-568x320-after.jpg) · [도보](docs/iterations/qa13/shops-568x320-after.jpg) · [패널](docs/iterations/qa13/plan-568x320-after.jpg) · [가장 작은 세로](docs/iterations/qa13/home-320x480-after.jpg) · [작은 가로에서 사진 비교](docs/iterations/qa13/photo-480x320-after.jpg). 더 작은 기기와 모든 OS의 글자 확대 조합까지 보장하지는 않는다.

## 빌드와 실행본 검증 · 04:35~04:45 UTC

- **재설치**. [설치·빌드·서버 기록](docs/bench/clean-build.txt). `ae0299e`의 `git archive`를 새 폴더에 풀고 로컬 npm 캐시만으로 `npm ci --offline`을 실행했다. 48개 패키지를 설치했다. TypeScript 검사를 포함한 `npm run validate`에서 9개 파일의 검사 50건이 통과했다. 단위 검사와 별도로 14개 오류 주입 및 다른 좌표 변환, 자료 210건, 사료 34건 24계열, 사진 5건과 자원 39개를 확인했다.
- **프로덕션**. `npm run build`에서 61개 모듈 변환 후 결과물 49개가 기존 `dist`와 모두 같았다. Vite가 500kB를 넘긴 3D 제어 코드 묶음에 경고를 냈다. 이 묶음은 733,672바이트이고 gzip 추정 201.17kB다. 실제 전시 단독 서버는 압축 없이 제공한다. 첫 화면과 사료를 준비한 뒤 이 모듈을 따로 불러온다. 재설치한 폴더에서 `npm run dev`와 `npm run preview`를 각각 5183과 4183 포트에서 열었다. 첫 화면과 JS, 이미지와 글꼴, 고지 파일의 HTTP 200 및 정적 자산의 원본 일치를 확인했다.
- **전체 통합 검사**. 4173에 남아 있던 임시 단독 서버가 첫 검사를 막아 직접 시작한 해당 프로세스를 종료한 뒤 다시 실행했다. `npm run test:e2e` 한 워커로 15/15 통과(6.2분). 11번은 WebGL 생성을 막아 도면과 사진만으로도 열람할 수 있는지 확인한다. 이 검사 안의 초기화 오류 출력은 예상한 결과다.
- **실행본 열람**. ZIP을 별도 폴더에 풀어 `node scripts/serve.mjs`로 열었다. `LOCAL_PREVIEW=1 node scripts/capture.mjs final both`의 [데스크톱 16장과 터치 에뮬레이션 10장](docs/screenshots/captures.json)에서 로컬 외부 연결 차단, 콘솔·페이지·GL 오류 0건, 문서 너비 일치를 확인했다. WebGL 기본 프레임 버퍼는 화면을 합성한 뒤 지워질 수 있다. 첫 그리기 직후의 불투명 픽셀과 실제 PNG 캡처를 구분해 확인했다.
- **전체 화면 크기 검사**. [19종·63개 조합](docs/bench/sizes.json). 모바일 12종에서 네 장면, 데스크톱 7종에서 첫 화면, 그중 작은 화면 3종에서 점포·사진을 보고 2종에서 배치도까지 확인했다. 지정한 컨트롤의 1px 초과 가림, 바깥 이탈, 문서·패널과 주요 버튼의 가로 넘침 및 GL 경고 0건이다. `node scripts/sizes.mjs widths04 preview`로 확인했다. 네이티브 기기에서의 수치나 장애인 사용성 전체를 인증하는 검사는 아니다.

## 단지 화면 14 · 04:45~04:55 UTC

### 일반 주소와 연결 복구

`node scripts/player-check.mjs`는 계측용 쿼리 없이 단독 실행본의 `/`에서 시작한다. [처음 실행한 기록](docs/iterations/qa14/player-before.json)에서 `WEBGL_lose_context` 확장으로 연결을 끊고 사료실과 다시 열기를 검사했다. 복귀는 성공했지만 [흰 배경에 동작하지 않는 버튼](docs/iterations/qa14/context-lost-before.png)이 남았다.

- `#offline`이 실제 보이는 경우에만 캔버스와 3D 조작을 숨기고 [조감도 미리보기와 복구 버튼](docs/screenshots/player/context-lost.png)을 나타냈다. [다시 연 뒤](docs/screenshots/player/reloaded.png)에 조감도와 장소 표식을 확인했다. [일반 URL 검사](docs/bench/player.json)에서 도움말·설정·도구 숨기기와 복귀, 연결 중단 중 사료실 열기, 페이지 재시작을 포함했다. HTTP 외부 요청, 브라우저 예외, 콘솔 오류 0건이다.
- **터치·DPR 2**. [첫 화면](docs/screenshots/player/retina-portrait.png) → [걷기](docs/screenshots/player/retina-walk.png) → [가로 전환](docs/screenshots/player/retina-rotated.png) → [사진 비교를 연 상태로 세로 전환](docs/screenshots/player/retina-compare.png). 390×844 CSS 픽셀에서 저장 파일은 780×1688이고 첫 3D 버퍼는 468×883이었다. 장치 화면 크기와 실제 3D 해상도에 차이가 있다.
- **수정 후 재검사**. [이전 전체 15개](docs/bench/e2e.txt)를 통과한 뒤 CSS 이외의 앱 코드 변경은 없었다. 파일명의 빌드 식별자를 지우고 두 JS 묶음이 각각 일치함을 확인했다. 새 빌드에서 [초기 실패와 느린 로딩 2개](docs/bench/e2e-recovery.txt)를 선별해 17초에 통과했다. `5583554`를 새 폴더에 풀고 [캐시로 설치하고 50건 재검사](docs/bench/final-clean.txt) 후 생성한 49개 파일은 최종 실행본의 파일과 일치했다.

### 나란히 비교한 장면

| 검사 | 장면 | 확인한 점 |
|---|---|---|
| `compare.mjs` | [후대 사진과 높은 시점](docs/screenshots/comparison/alley.png) · [눈높이](docs/screenshots/comparison/alley-ground.png) · [대로 방향](docs/screenshots/comparison/avenue-direction.png) · [2005년](docs/screenshots/comparison/site.png) | 1996년 네 장의 시선 방향을 유지하고 도보 가능 구역에서 1.6m로 전환. 2005년은 광역 비교만 함 |
| `details.mjs` | [발코니](docs/screenshots/details/detail-balcony.png) · [측벽 표지](docs/screenshots/details/detail-gable.png) · [이음선](docs/screenshots/details/detail-seam.png) · [옥상](docs/screenshots/details/detail-roof.png) | 단서 8개와 모바일 2개. 화분과 안테나는 해당 기록 비교 시에만 보임 |
| `learning.mjs` | [물가](docs/screenshots/life.png) · [입주자 모집 가격](docs/screenshots/offer.png) · [도식 A4](docs/screenshots/ledger.png) · [네 점 실험](docs/screenshots/alignment-test.png) | 시험용으로 직접 그린 도판을 맞췄다. 배치도 원본을 사용한 오차 검사가 아니다 |
| `guides.mjs` | [상가 안내](docs/screenshots/guide.png) · [가로](docs/screenshots/landscape-guide.png) · [해설](docs/screenshots/guide-reading.png) | 1440×900, 390×844, 640×360에서 안내와 다른 컨트롤의 겹침 0건 |
| `items.mjs` | [쌀가마니](docs/screenshots/objects/rice.png) · [연탄](docs/screenshots/objects/coal.png) · [벤치](docs/screenshots/objects/bench.png) · [화단](docs/screenshots/objects/mobile-flower.png) | 가까운 소품 누르기, 이름표 겹침, 연탄 도식, 키보드와 터치 전환 |
| `stills.mjs` | [조감도](docs/screenshots/stills/aerial.png) · [주거동](docs/screenshots/stills/lane.png) · [점포](docs/screenshots/stills/shops.png) · [해질녘](docs/screenshots/stills/dusk.png) | [고화질 6개 시점](docs/screenshots/stills/stills.json). 모두 정지 시 High, 실제 3D 버퍼 2599×1462에서 표시한 1920×1080. 웹 엔진이며 Cycles 렌더는 별도 |

고화질 상가 앞에는 카메라에 보이는 건물이 많아 836,636개 삼각형과 125회 그리기 호출이 쓰였다. 고화질 단지 조감도는 71,358개와 17회, 고화질 골목은 301,548개와 67회였다. [해상도를 바꾸고 6개 코스와 사진 단서를 4회 반복](docs/bench/resources.json)했을 때 800×540 복귀 시마다 형상 138개, 텍스처 36개, GPU 프로그램 54개였다. 마지막 두 회차의 10개 상태별 개수도 서로 같았다. 전체 프로세스 메모리 누수 검사와 구별한다.

## 프로덕션 속도와 측정 한계

CPU 할당 4개, 메모리 한도 16GiB, Intel Xeon Platinum 8573C, Linux x64, Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, Node 24.22.3. 물리 GPU를 연결하지 않았다. 브라우저 자체 샌드박스를 유지하고 로컬 주소의 GET만 허용했다. 한 번에 브라우저 하나로 실행했다. 모바일은 같은 CPU에서 화면·터치 환경을 에뮬레이션했다. 그 기기에서 실제로 낼 수 있는 속도는 알 수 없다.

[1회차](docs/bench/performance.json) · [2회차](docs/bench/performance-2.json) · [3회차](docs/bench/performance-3.json) · [세 번의 중앙값과 각 수치](docs/bench/summary.json)

| 지표 · 세 번의 중앙값 | 1440×900 균형 | 390×844 낮음 |
|---|---:|---:|
| 첫 콘텐츠 표시 FCP | 0.400초 | 0.188초 |
| 첫 3D 프레임 픽셀 확인 | 4.087초 | 2.942초 |
| 첫 도보 전환 후 정지 화면 | 3.243초 | 1.964초 |
| 조감도 회전 | 15.92 fps | 26.01 fps |
| 처음 W 이동 | 20.97 fps | 26.62 fps |
| 한 번 더 W 이동 | 21.19 fps | 25.45 fps |
| 첫 이동 키를 놓은 뒤 정지 화면까지 | 1.724초 | 0.705초 |
| 관측한 최초 자원 본문 합계 | 5,235,865바이트 | 5,010,824바이트 |

- `performance.mjs`는 새 브라우저 페이지에서 `?qa`로 3D를 계측한다. FCP에는 조감도 미리보기와 문자가 포함될 수 있다. 화면 합성 완료 전 WebGL의 첫 픽셀을 동기적으로 읽은 시각을 3D 준비 지표로 사용했다. 실제 사용자에게 표시되는 시각과 차이가 있다. 최초 자원 합계는 이때까지 끝난 41개 리소스의 `encodedBodySize`다. HTML 문서 자체와 이후에 열어 보는 원사진은 제외된다.
- 회전 3초, W 전진 4초와 3.5초 동안 키 입력부터 해제까지 경과한 전체 시간으로 활성 프레임 수를 나눈 `wholeFps`다. 모바일 역시 반복 비교를 위해 W로 계측했다. 터치·핀치·조이스틱은 별도의 E2E로 검증했다. 첫 보행은 약 8.4~8.5m 이동했다. 프레임이 실제 모니터에 도착한 시각을 따로 측정하지 않았다.
- 3D 최초 확인은 데스크톱 4.02~4.97초, 모바일 2.76~3.03초였다. 첫 보행은 19.63~21.94, 21.98~28.27 fps였다. 모바일 두 번째 보행은 한 회차에서 14.15 fps까지 떨어졌다. 이 수치를 물리 GPU에서의 프레임 속도나 성능 보장으로 해석할 수 없다.
- 이동 중 카메라 반응을 우선했다. 첫 도보 중 관측한 데스크톱 버퍼는 304×174 또는 320×184, 모바일은 208×392였다. 정지하면 각각 1440×826과 468×883으로 복구한다. 가느다란 난간·전선, 나뭇잎의 흔들리는 윤곽과 낮은 이동 해상도, 복구 대기 시간이 남아 있다. 1920×1080 캡처는 멈춘 장면의 결과다.
- 세 번의 측정은 연결 중단 상태의 흰 배경을 수정하기 전이다. 마지막 변경은 정상 재생 중에 적용되지 않는 오류 표시용 CSS다. 일반 주소의 복구 실험 중에는 다른 렌더를 병행해 그 기록을 성능 통계에 넣지 않았다.

## 관람 사진첩과 파일 확인

- `python3 scripts/package-gallery.py`는 19장 PNG와 글꼴, 라이선스를 하나의 HTML에 넣는다. 소스에서는 [사진첩](docs/gallery.html)을 열 수 있다. 자동 검사 첫 두 시도에서 데스크톱은 직전 장 번호를 잘못 기대했고 터치 환경에서는 스크롤 후 고정 좌표를 눌렀다. 검사 대상 장을 명시하고 이미지 요소를 직접 눌러 검증했다.
- `node scripts/gallery-check.mjs`로 [원본과 단독 HTML 4개 환경](docs/bench/gallery.json)의 장 번호와 원본 가로·세로 크기, 제목, 탭, 출처 링크, 키보드·드래그·터치, 원본 크기와 Esc 닫기를 검사했다. [데스크톱](docs/screenshots/album.png)과 [모바일](docs/screenshots/mobile-album.png)에서 단독 HTML은 파일 자체 1회 외 요청이 없었다. 브라우저의 로컬 HTTP 환경에서 확인했다. 모든 운영체제의 파일 미리보기 앱에서 스크립트를 실행할 수 있다는 보장은 없다.
- `python3 scripts/check-delivery.py --zip .work/TimeMachineSeoul-web.zip --live --album .work/TimeMachineSeoul-gallery.html`로 문서 상대 경로, 캡처 PNG의 무결성과 해독, 정지 화면·공개 사진·로그·압축 내용, 단독 서버에서 모든 파일의 실제 응답을 대조한다. 먼저 두 패키지 스크립트와 `node scripts/serve.mjs`를 실행한다. 단독 서버를 시작하지 않은 경우 `--live`를 생략한다.
- 최종 실행용 ZIP은 54개 파일, 5,755,416바이트다. **설치할 npm 패키지는 없다.** 소스와 비교용 렌더, 최종 실행용 압축 파일을 구분했다. [완성한 전시의 실제 조감도](docs/screenshots/aerial.png), [1인칭](docs/screenshots/walk.png), [상가](docs/screenshots/mall.png), [미곡과 연탄 판매점](docs/screenshots/shops.png), [지도](docs/screenshots/plan.png), [사진](docs/screenshots/compare.png), [터치](docs/screenshots/mobile-walk.png), [복원 근거와 신뢰도](docs/screenshots/record.png).

## 전달한 실행본과 보행 영상

- 최종 ZIP에서 별도 폴더로 푼 실행본을 `node scripts/serve.mjs`로 열고 소스에서 `npm run test:e2e -- --config scripts/playwright-player.config.mjs`를 실행했다. **15개 모두 통과, 7.4분**. 새로 빌드하는 단계 없이 압축을 푼 바로 그 파일을 검사했다. [실행본 검사 로그](docs/bench/e2e-player.txt)에서 11번의 오류 메시지는 WebGL 2를 의도적으로 끈 환경이다. 도식과 사진을 볼 수 있음을 확인했다. 영상 렌더와 동시에 검사를 진행했으므로 이 실행 시간을 인터랙션 성능 값에 섞지 않았다.
- [26초 영상](docs/walk.mp4)은 1280×720 H.264, 20fps, 무음이다. [화면 여섯 장](docs/bench/reel-shots.jpg)에서 구도와 한국어 자막을 육안 확인했다. [렌더 기록](docs/bench/reel.json)에 크기와 SHA-256, 각 구간의 시작과 끝을 남겼다. [카메라 위치와 각도](docs/bench/reel-path.json)를 보존해 이동과 회전을 다시 계산할 수 있다.
- `python3 scripts/check-reel.py docs/walk.mp4`로 520프레임을 해독했다. 각 장면 안에서 연속 프레임 간 휘도 변화가 0인 구간은 없었다. 휘도 변화가 가장 큰 다섯 프레임은 계획한 전환 지점 80·180·260·360·440과 일치했다. 조감도를 제외한 전 프레임의 높이는 1.6m, 보행 속도는 1.139~1.374m/s, 수평 시선의 최대 회전 속도는 초당 4.746도였다. [독립 해독과 경로 검사 결과](docs/bench/reel-validation.json)
- [소스 검사 도구](scripts/check-source.py)는 ZIP 내부 경로와 각 파일 바이트를 검사하고 Git 작업 폴더에서 실행 시 추적 목록과 커밋도 대조한다. `python3 scripts/check-source.py /workspace/TimeMachineSeoul-source.zip`으로 반복할 수 있다.

## 잠실섬과 물길의 변화

2026년 12월 31일. 기준 커밋 `9c88511`과 구현 커밋 `5aba67e`를 비교했다. [설치·조작](README.md) · [근거 조사](docs/RIVER.md) · [같은 위치에서 전후 비교](docs/river/index.html)

### 환경과 재현

- Debian GNU/Linux 13, CPU 할당 4코어, 메모리 한도 16 GiB. Node 24.22.3, npm 11.19.1, Playwright 1.66.1, Chromium 156.0.8078.79, 한 번에 한 작업자, 화면 배율 1. 설치된 잠금 파일 의존성을 사용했다. 새 npm 패키지나 원격 렌더러를 사용하지 않았다.
- Chromium 자체 샌드박스를 켜고 ANGLE에 SwiftShader를 지정했다. 1975년 장면의 소프트웨어 렌더러 판정과 물길 캔버스의 WebGL 2 렌더러 문자열을 모두 검사했다. 두 해상도에서 `SwiftShader Device (Subzero)`였다. GPU 대여, 물리 모바일 기기, Blender 및 영상 렌더는 이번 검사에서 제외했다.
- `node scripts/river-records.mjs`에 첨부 Markdown 경로를 넘겨 22건, 필드와 중복, 계열, 두 번 병합을 검사했다. 원래 34개 사료 객체의 순서와 내용이 동일하다. 대장 생성과 재검사를 마쳤다. 총 264항목·58자료·41계열이다. 새 54항목은 기록 16개, 시점 6개, 지형 16개, 표시 도형 16개다.
- `npm run data:check`와 `npm run validate`가 통과했다. TypeScript, 원도 변환 오류 주입 14개, 자산과 사료 ID, 단위 검사 10개 파일 58건이 포함된다. 변경 전 50건에 물길 검사 8건이 추가됐다. `data/plan.json` SHA-256은 `dc9799e840df967bffcca9a4071f8e4bf0701b764e76d819f306d77ff310c473`으로 같다. 주거동 71개·3,280가구, 확정 번호 0개, 점포 9개, 길 49개다. `plan:apply`는 실행하지 않았다.
- `npm run build`에서 생성한 파일 53개를 확인했다. 구현 커밋에서 소스·데이터·공개 자산을 별도 폴더로 내보내 같은 의존성을 연결해 다시 빌드했고 `diff -qr`로 53개 모두 일치했다. Vite는 공통 Three.js 모듈 596.69 kB의 크기를 경고한다. 물길 전시는 진입 시 불러오며 전시 스크립트 47.67 kB, 스타일 12.38 kB, 지형 생성 작업자 27.01 kB다. 압축 전 Vite 보고값이다.
- 새 화면의 첫 표시 확인까지 데스크톱 **7.12초**, 모바일 에뮬레이션 **3.41초**였다. 각각 최종 실행 한 번의 관찰값이다. 1975년 장면과 시간 여행 패널이 열린 뒤 진입 버튼 클릭 직전부터 첫 캔버스 준비와 렌더러 판독까지의 경과시간이다. Playwright의 대기와 CPU 경합을 포함한다. 페이지 전체 초기 로딩이나 실제 기기 성능으로 해석하지 않는다. 조작이 없으면 반복해서 그리지 않는 방식이라 유휴 FPS는 측정하지 않았다.
- `python3 scripts/fonts.py`로 글꼴을 갱신했다. `index.html`, `src/**/*.ts`와 `data/*.json`이 사용하는 한글 완성형 594자를 세 WOFF의 문자표와 대조해 누락 0자를 확인했다.

### 지형과 기록을 검증한 방법

1. [단위 검사](tests/river.test.ts)는 3D 변위와 2D의 실제 수면 셀을 같은 물로 취급한다. 북쪽 본류로 우회하는 경로만 제외해 남쪽을 탐색한다. 1970년과 1971년 직전에는 양쪽이 연결된다. 직후에는 북쪽만 연결되고 남쪽에는 수면이 남는다. 둑 부분의 높이, 각 시점에 표시되는 분류와 표지 위치, 탄천·성내천 구분도 검사했다.
2. 1973년의 자료 상태와 1972년 도형 재사용을 코드와 이미지 양쪽에서 확인했다. [1972 지형](docs/river/plates/1972.jpg)과 [1973 참고 지형](docs/river/plates/1973.jpg)의 표지 없는 캡처는 바이트가 같다. SHA-256은 `23c2ef56cd1f124f096710c46da6eba394bb0944ec026d5d8136e6ddbeb03e50`이다. 주요 시점에서 같은 캔버스를 재사용한다. 지형이 같아도 해설, 자료와 미확인 표시는 달라진다.
3. 1974년은 계획만, 현황만, 둘 다, 모두 숨김을 검사했다. 계획선이 1970년으로 넘어가지 않으며 1975년 80개 도형은 별도 계획 패널에만 나타난다. 합성 좌표는 측량 검증에 쓰지 않았다. 물길의 연결 검사는 도식의 설명이 성립하는지를 검사하며 역사적 하안선의 위치 오차는 알 수 없다.
4. [통합 검사](tests/island.e2e.mjs)에서 출처 URL과 새 창의 보안 속성, 지형 직접 선택, 연도 키 조작, 확대·이동·복귀, 프레임 재사용, 레이어별 표시, 반복 진입, 물길 사료 27건과 ID·계열 필터를 점검했다. 직접 열기 전 외부 요청과 쓰기 요청은 모두 0건이다. 기존 앱에서 WebGL 2를 의도적으로 차단하는 검사에서는 Three.js의 컨텍스트 생성 오류만 예상 예외로 다룬다. 2D 캔버스 선택과 사료 열람은 계속 작동했다.

### 화면을 보고 고친 과정

| 단계 | 문제와 수정 | 확인 화면 |
|---|---|---|
| 첫 화면 | 둑의 틈이 표지에 가려지고 성내천 글자가 확대 도구와 겹쳤다. 절토 사면이 과장되고 성토지가 줄무늬로 보였다. | [직전](docs/river/review/first-before.jpg) · [모바일](docs/river/review/first-mobile.jpg) |
| 두 번째 | 표지를 띄우고 버튼 충돌을 피했다. 높이와 성토 무늬를 낮추고 나무 인스턴스를 분산했다. 작은 화면에서 선택한 둑 표지가 사라져 가장자리 여백만큼 옮겼다. | [모바일](docs/river/review/second-mobile.jpg) · [계획](docs/river/review/second-plan.jpg) |
| 세 번째 | 첫 통합 실행은 17건 통과, 모바일 1건 실패였다. 신천강 표지에서 시작한 드래그를 놓쳤다. 표지도 포인터를 캡처하고 이동과 탭을 구분했다. 표지 중앙에서 끌고 다시 탭하는 검사로 재현해 통과했다. | [모바일](docs/river/mobile.jpg) · [360×740](docs/river/narrow.jpg) · [844×390](docs/river/landscape.jpg) |
| 최종 비교 | 도형 분류와 표지 좌표를 대조해 공사로·성토지·모래톱을 옮겼다. 분할 비교 시 표지 글자가 잘리는 문제는 별도 카메라 고정 캡처에서 표지를 꺼서 해결했다. | [물막이 전](docs/river/opening.jpg) · [직후](docs/river/closure.jpg) · [3단지 대조](docs/river/side.jpg) |

일반 사선 카메라는 표시 좌표 `(500, 307)`, 확대 배율 `1`, 기울기의 사인값 `0.79`다. 둑을 확대한 두 화면은 `(766, 340)`과 `2.35`를 동일하게 썼다. 좌표는 측량 단위가 없다. 비교 HTML은 별도 사료나 원본 항공사진을 포함하지 않는다. Chromium의 직접 파일 탐색 제한에 따라 루프백 서버에서 독립 HTML을 검사했다. 1080×900과 360×740에서 6쌍의 이미지 크기, 로딩, 키보드와 분할선 조작을 확인했다.

[1970](docs/river/1970.jpg) · [1971 직전](docs/river/1971-before.jpg) · [직후](docs/river/1971-after.jpg) · [1972](docs/river/1972.jpg) · [1973](docs/river/1973.jpg) · [1974 현황](docs/river/1974.jpg) · [계획 추가](docs/river/1974-plan.jpg) · [2D](docs/river/flat.jpg) · [모바일 1973](docs/river/mobile-1973.jpg) · [모바일 계획](docs/river/mobile-plan.jpg)

### 최종 결과와 실행본

- `RIVER_CAPTURE=1 npm run test:e2e` 최종 전체 재실행 결과는 **18건 통과, 실패 0건, 8.1분**이다. 물길 3건, 기존 박물관 15건이다. [테스트별 소요 시간과 빌드 기록](docs/river/checks.txt)을 남겼다.
- `python3 scripts/package-local.py /workspace/TimeMachineSeoul-River-web.zip`으로 만든 실행본은 77개 파일, 5,883,323바이트다. 압축 오류, 모든 `dist`와 `data` 파일의 바이트, 문서의 로컬 링크를 점검했다. 별도 폴더에 풀어 `node scripts/serve.mjs`만으로 [진입 화면](docs/river/entry.jpg)을 열었다. 작업 스레드 요청과 3D 전시 두 번 진입, 시기별 기록, Esc 복귀, 1974년 가로망, 1975년 복귀를 확인했다. 로컬 요청 48건, 외부 요청 0건, 페이지·응답 오류 0건이다.
- `node scripts/river-gallery.mjs /workspace/TimeMachineSeoul-River.html --capture`에서 화면 너비가 소수 CSS 픽셀로 돌아오는 경우에 맞게 반올림 검사를 적용했다. 최종 비교 파일은 지도 9장을 포함한 3,536,101바이트다. 두 화면이 같은 1972·1973년 비교도 의도적으로 남겼다.

## 3단지 지리좌표 비교

2026-12-31. Debian 13의 Chromium 156.0.8078.79, ANGLE/Vulkan SwiftShader, 자체 브라우저 샌드박스, CPU 4개 상당·메모리 16 GiB 제한, Node 24.22.3, npm 11.19.1이다. RunPod와 외부 GPU를 쓰지 않았다. 이 검사는 좌표 변환과 조작에 관한 검사다. 실제 휴대전화의 하드웨어 속도와 옛 물가의 정확도는 확인하지 못했다.

### 자료와 계산

- [공간 검증](tests/site.test.ts)에서 경위도와 도식의 왕복, 별도 비교점 제외, 반전과 일직선 입력 거부, 잠실새내역·아시아공원 상대 위치, 트리지움의 두 내부 제외 영역, 간격 범위, 적합점 제거와 GeoJSON을 검사했다. `npm run validate`에서 11파일 65건을 통과하고 의도한 오류 14개를 검출했다. 사료 대장 269항목·61자료·44계열과 광역 자료 22건·16계열이 일치했다. 기존 `data/plan.json` SHA-256은 `dc9799e840df967bffcca9a4071f8e4bf0701b764e76d819f306d77ff310c473`로 유지됐다.
- PBF 33,248,602바이트의 SHA-256을 고정하고 원격 추출과 로컬 PBF에서 노드 6개와 way 23개의 결과가 일치하는 것을 확인했다. 다른 해시는 거부했다. 별도 NumPy 최소제곱 검산에서 적합 RMSE 55.246m와 비교 RMSE 161.099m, 최대 비교 차이 182.019m를 얻었다. 4개 중 하나씩 뺀 변환으로 도식 원점은 약 93·18·533·23m 움직였다.
- [GDAL 대조](scripts/check-site-gdal.py)는 HTML이 내보낸 GeoJSON 10개 도형을 검사했다. GDAL 3.10.3이 EPSG:4326을 인식했으며 두 다각형과 8개 선 모두 유효했다. EPSG:5186에서 여섯 대조선 길이는 53.042, 85.024, 12.777, 44.751, 182.019, 137.021m로 내보낸 값과 각각 0.01m 미만 차이였다. 이는 직렬화와 근거리 거리 계산의 검산이다. 원래 대응점이 옳은지 판정하는 기준으로 쓰지 않는다.
- 1975년 모형의 71동·9개 시설을 하나씩 그리되 도식의 신뢰도를 높이지 않았다. A와 B 간격은 트리지움의 경도 범위에서 250~333m, 도식의 경도 범위에서 272~343m다. 수면과 육지의 경계, 실제 강폭, 시기별 매립선과 동별 위치를 검증할 원자료는 없다.

### 화면과 조작

1. 2D와 WebGL 미지원 환경에서 지도 선택과 주변 보기를 확인했다. 좁은 화면의 선택 정보와 대조점 차이가 아래로 밀려 안내 순서를 바꿨다. [모바일 위치 지도](docs/site/mobile.jpg)
2. 1975년 모형에 사선 투영한 뒤 기울어진 글자와 잘린 방향 표지를 발견했다. 글자를 카메라 평면에서 그리며 왜곡된 북쪽 화살표와 축척은 사선 화면에서 감췄다. 지면 선택임을 문구로 알린다. [계획 모형](docs/site/plan.jpg) · [같은 위치와 구도에서 두 가설](docs/site/oblique.jpg) · [휴대전화 사선](docs/site/mobile-3d.jpg)
3. 1440×900 첫 캡처의 헤더와 설명 일부가 검거나 투명했다. 지연과 빈 캡처만 추가해도 남았다. 같은 HTML에서 기존 스타일과 별도 합성 두 방식을 비교하고 헤더·설명 영역에 불투명 배경과 별도 합성을 적용했다. [첫 화면](docs/site/site.jpg) · [대조점](docs/site/controls.jpg) · [주변](docs/site/region.jpg) · [가로 844×390](docs/site/landscape.jpg)
4. 첫 전체 검사 21건 중 20건이 통과했다. 390×844에서 1996년 사진의 노출비가 45.43%로 기존 기준 55%에 못 미쳤다. 사진 탭에 한해 새 위치 지도와 광역 물길 진입 버튼을 본문 뒤로 보냈다. 별도 로컬 `/TimeMachineSeoul/` 빌드를 WebGL 없이 열어 사진 노출비 98.03%와 로고·좌표 JSON 하위 경로 로딩을 확인했다. [수정 전](docs/site/mobile-before.png) · [수정 뒤](docs/site/mobile-photo.jpg) · 사진은 서울특별시 서울경관기록화 사업의 [1996년 서울연구데이터서비스 공개본](https://data.si.re.kr/photo/01R03803Da3000)으로 서울연구원 제공, 공공누리 제1유형 및 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ko)이다. 원본을 변경하지 않고 인터페이스에서 보이는 범위를 캡처했다.
5. 독립 HTML은 관리 환경에서 `file://` 주소를 직접 여는 기능이 제한돼 네트워크를 끈 Chromium의 빈 테스트 문서에 HTML 내용을 주입해 점검했다. 번들 변환 중 상대 주소의 기준이 사라지는 문제를 Vite의 URL 가져오기로 고쳤다. 이후 1440×900, 320×640에서 다섯 시기 전환, 지점 유지, 자체 조감도, 좌표 다운로드, 재진입이 동작했다. 외부 요청과 스크립트 오류 0건이다. 이 HTML에 실시간 3D 조작과 도보는 포함하지 않는다.

### 수정 빌드와 실행본

- `SITE_CAPTURE=1 npm run test:e2e -- --grep '3단지 ·|모바일.*터치 회전|시간 여행 · 사진'`으로 수정한 프로덕션 빌드에서 사진·터치와 지도 검사 5개를 다시 실행했다. **5개 전부 통과**했다. 최초 21개 중 나머지 16개는 이 수정 후에 다시 실행하지 않았다. 의도적으로 WebGL을 막은 경우 Three.js의 컨텍스트 생성 실패 로그를 확인한 뒤 2D 검사에 통과했다.
- 기본 경로 빌드와 `npm run build -- --base=/TimeMachineSeoul/ --outDir .work/gis/pages/TimeMachineSeoul`이 통과했다. 기존 Three.js 묶음에 500kB 초과 안내가 남아 있다. `python3 scripts/package-local.py ../TimeMachineSeoul-GIS-web.zip`으로 95개 파일을 묶어 ZIP 무결성을 확인했다. 새 임시 폴더에 풀고 동봉한 서버를 실행해 전시 파일 56개를 모두 HTTP로 읽었으며 각 파일이 원본과 일치했다.
- 실시간 전시의 시간을 로컬 1회씩 측정했다. 새 Chromium 페이지에서 `?qa`로 이동한 뒤 SwiftShader 확인까지, 배치도에서 위치 지도 버튼을 누른 뒤 선택점 표시까지, 3D 겹치기 버튼을 누른 뒤 사선 표시까지, 1975년으로 바꿀 때까지 차례로 측정했다. 각 조작은 Playwright 클릭과 두 번의 requestAnimationFrame 대기를 포함한다. 반복 평균이나 실기기 성능으로 해석할 수 없다.

| 화면 | 3D 초기화 | 위치 지도 열기 | 모형 겹치기 | 모형 유지 후 연도 전환 |
|---|---:|---:|---:|---:|
|1440×900|10.601초|1.961초|4.268초|0.167초|
|390×844|5.934초|0.639초|1.409초|0.192초|

첫 사선 렌더와 조감도 확대는 CPU에서 수 초 걸릴 수 있다. 시기만 바꿀 때는 같은 배경을 재사용한다. 사이트 공개, 유료 서비스, GPU 임대 작업은 없었다.
