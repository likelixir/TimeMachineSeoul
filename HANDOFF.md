# TimeMachineSeoul 인수인계 · 잠실주공 3단지

**2026-12-26 기준** · 다음 목표는 두 동 골목에서 GPU 렌더를 검증하고, 검증한 개선만 가벼운 WebGL 전시에 반영하는 것이다. 현재 GPU 렌더, RunPod 연결, 비용 발생 작업은 수행하지 않았다. 이 문서를 새 작업에 첨부하면 대화 이력 없이 재개할 수 있다. 문서의 상대 경로 기준은 저장소 루트다.

## 1. 출발점

| 구분 | 확인한 내용 |
|---|---|
| 소스 | [likelixir/TimeMachineSeoul](https://github.com/likelixir/TimeMachineSeoul) 공개 저장소, 기본 브랜치 `main`, [기준 커밋 bbf79cf](https://github.com/likelixir/TimeMachineSeoul/commit/bbf79cf3f955b9607d5fc6e90673aea6e927d0e1) |
| 전시 | [GitHub Pages](https://likelixir.github.io/TimeMachineSeoul/) · 정적 파일 브랜치 `gh-pages`, [48c0c31](https://github.com/likelixir/TimeMachineSeoul/commit/48c0c311317661913ac6abcbb12255090d768fa1) |
| 확인 수준 | 사용자가 공개 전환 및 Pages 설정을 완료했다. GitHub API에서 공개·Pages 활성화, [배포 성공과 커밋](https://github.com/likelixir/TimeMachineSeoul/actions/runs/51909128563)을 확인했다. 하위 경로 빌드는 로컬 Chromium에서 로딩했다. 외부 주소의 실시간 화면은 이 환경에서 직접 확인하지 못했다. |
| 후속 작업 | 새 작업의 저장소 루트에서 `git status -sb`, `git remote -v`, `git log -1 --oneline`, `git ls-remote --heads origin`을 확인한다. 민감한 원격 주소는 보고서에서 가린다. 최신 이력이 다르면 차이를 검토하고 보존한다. 기존 작업 공간의 `.work`, 설치 파일 및 실행 중인 서버는 승계되지 않을 수 있다. |

이 문서와 [환경 설정 프롬프트](docs/prompts/01-RUNPOD.md), [개발 재개 프롬프트](docs/prompts/02-RESUME.md)는 위 기준 커밋 이후에 작성했다. 새 작업에서 보이지 않으면 첨부본을 쓴다. 새 작업은 소스 브랜치에서 시작하며 `gh-pages`에는 배포 결과만 둔다. 기존 푸시·배포 승인을 다음 변경의 승인으로 간주하지 않는다.

## 2. 전시에서 지켜야 할 사실

- 제목은 **1975년 계획도 속을 걷기**다. [서울기록원](https://archives.seoul.go.kr/contents/jamsiljugong)은 1~4단지 완공을 1976년으로 설명한다. [생활시설 공문과 도면](https://archives.seoul.go.kr/post/1981)의 1975년 11월 6일은 개점허가 협조 요청일이다.
- [1999년 보도](https://www.hankyung.com/article/1999042300511)와 [2006년 판결](https://www.law.go.kr/LSW/precInfoP.do?precSeq=138444)로 대조한 기존 규모는 5층 주거 71동, 15평형 3,000가구와 17평형 280가구로 총 3,280가구다. 판결문은 단지 번호가 가려져 있다.
- 301~367동 67개, 368~371동 4개, 종합상가 1동과 쌀·연탄점 각 4개, 계획 범위 53,054평은 사용자 제공 전사다. 고해상도 원표 독립 검독이 남았다. 동별 가구 수를 임의 배분하지 않는다. 현대 등기면적과 직접 비교하지 않는다.
- 주거동 71개는 A~G 일곱 묶음의 모형이다. **1975년 번호와 위치가 확정된 개별 동은 0개**다. 301·304는 1996년 사진 대조 후보로만 쓴다. 세대 평면은 만들지 않았다. 외벽·식재·가게·소품·빛의 시각적 완성도와 역사적 신뢰도를 분리한다.
- 도식과 원도 파일의 네 기준점 대조는 세 점으로 맞추고 한 점으로 검사한다. 측량 정확도는 미확인이다. 권리가 불분명한 원도는 링크만 제공하고 관람자 파일은 브라우저 메모리에서만 처리한다. 외부 GPU로 보내지 않는다. 이용 조건을 확인한 1996년 사진 네 장, 2005년 사진 한 장은 귀속 고지와 해시를 유지한다.
- 객체에는 `id, era, geometry, source_ids, evidence_status, confidence, notes`를 유지한다. `verified / inferred / illustrative / unknown`을 구분하며 같은 기록의 재게시는 중복 집계하지 않는다. [자료·권리](SOURCES.md), [판독표](docs/PLAN.md), [연결 대장](docs/EVIDENCE.md), [수정 절차](RECONSTRUCTION.md)를 먼저 읽는다.

## 3. 실행과 검증

Node 24.22.3, npm 11.19.1로 검증했다. 기본 웹 실행에는 Blender나 외부 GPU가 필요 없다.

```sh
npm ci
npm run validate
node scripts/evidence-index.mjs
npm run build
npm run dev -- --strictPort
```

개발 서버는 127.0.0.1:5173이다. 테스트는 별도 터미널에서 `npm run test:e2e`로 실행한다. 이 명령은 4173이 비어 있어야 한다. Chromium이 없으면 Playwright 지원 브라우저를 준비하거나 `CHROMIUM_PATH`를 지정한다. 기존 서버를 임의로 종료하거나 브라우저 샌드박스를 끄지 않는다.

- **이번 인수인계에서 재검증**한 값은 테스트 9파일 50개 통과, 오류 주입 14개 검출, 대장 210항목·34자료·24계열 일치다. **기존 배포 검증**은 [E2E 15개 통과](docs/bench/e2e-player.txt), [화면 크기 19종 63건](docs/bench/sizes.json), [단독 설치·빌드](docs/bench/final-clean.txt)다.
- [CPU 성능 기록](docs/bench/summary.json)은 Chromium 156 SwiftShader, DPR 1, 세 번의 중앙값이다. 1440×900 균형은 첫 3D 4.087초와 첫 도보 20.97fps, 390×844 낮음은 2.942초와 26.62fps였다. 이동 중 해상도를 낮추며 정지 후 복구한다. 실제 휴대전화와 하드웨어 GPU 검증은 남았다.
- [README](README.md), [작업 기록](PROGRESS.md), [검증 이력](QA.md), [독립 검토](docs/INDEPENDENT_REVIEW.md), [사진첩](docs/gallery.html), [26초 영상](docs/walk.mp4)을 참조한다. 영상은 고정 시간 간격으로 그린 520프레임이며 실시간 벤치마크와 분리한다.

## 4. 코드와 기능

| 작업 | 먼저 볼 파일과 주의점 |
|---|---|
| 배치·근거 | `data/plan.json`, `data/architecture.json`, `data/sources.json`, `scripts/plan-transform.mjs`. `npm run plan:apply`와 `node scripts/evidence-index.mjs --write`는 파일을 변경하므로 의도한 수정 뒤에만 실행한다. |
| 3D | `src/scene/slice.ts`, `housing.ts`, `district.ts`, `surfaces.ts`, `light.ts`, `vegetation.ts`. 두 동으로 시험 후 확장한다. 근거리 창호와 난간, 중·원거리 LOD, 인스턴싱과 차폐를 구분한다. |
| 이동·성능 | `src/scene/controller.ts`, `movement.ts`, `adaptive.ts`, `lod.ts`. WASD, 터치 조이스틱, 충돌, 조감도, 3단계 화질, 낮·해질녘을 보존한다. |
| 해설 | `src/ui/`, `data/routes.json`, `tour.json`, `photos.json`, `offer.json`. 6코스·18해설·35개 선택 소품, 9개 시설, 49개 길, 1975·1996·2005·현재 비교를 확인한다. 주변 1·2·4단지는 개략 경계다. |
| 배포 | `npm run build -- --base=/TimeMachineSeoul/ --outDir=.work/pages-root/TimeMachineSeoul` 후 출력 루트에 `.nojekyll`을 둔다. 상위 폴더에서 정적 서버를 열어 하위 경로의 글꼴, 사진, 텍스처와 도보 전환을 확인한다. `main` 변경이 자동으로 이 빌드를 게시한다고 가정하지 않는다. |

## 5. GPU 작업의 출발점

**브라우저와 제작용 GPU를 분리한다.** Pages는 정적 파일을 제공하고 각 관람자의 기기가 WebGL 2를 실행한다. RunPod는 Cycles 기준 이미지, 간접광·차폐 베이크, 원거리 입면 제작에 우선 활용한다. 동일 설정에서 속도만 먼저 비교하고 샘플 수나 재질 개선 효과는 따로 평가한다. 원격 렌더 스트리밍은 범위 밖이다.

1. [현재 기준 이미지](docs/iterations/05/cycles.png)와 [동일 시점의 웹 이미지](docs/screenshots/pilot-1920.png)를 보존한다. [Cycles 기록](docs/iterations/05/cycles.json)은 Blender 4.5.18 LTS, 1920×1080, 64샘플, 372.611초다. x −237, z −215, yaw 1.22, pitch 0.19, 눈높이 1.6m, 수직 시야 57도, 부품 7,713개, 식물 1,393개다. 과거 단일 측정값이므로 다른 호스트와의 차이를 순수 GPU 효과로 단정하지 않는다.
2. `node scripts/export.mjs`로 `.work/module.json`과 `.work/slice.json`을 재생성한다. 기존 중간 파일은 먼저 보관한다. `scripts/slice.mjs`도 같은 장면 파일을 쓸 수 있어 동시에 실행하지 않는다. 카메라·부품 수와 입력 해시를 기록한다.
3. `scripts/render_reference.py`와 `scripts/bake.py` 모두 CPU 고정이다. 전자는 결과 JSON의 엔진 이름에도 CPU를 고정했다. 팩토리 초기화 후 장치를 선택하는 공통 함수를 만들고 기본 CPU 및 기존 위치 인자를 보존한다. GPU를 명시했을 때 실제 장치가 없으면 실패 원인을 표시하고 종료한다. CPU 대체 결과를 GPU 측정으로 저장하지 않는다.
4. Blender용 Python 3.11 + bpy 4.5.18 + NumPy 1.26.4와 패킹용 Python 3.12 환경을 분리한다. 기존 CPU 재현 명령은 `python3.11 scripts/render_reference.py -- 1920 64 .work/cpu-ref.png .work/slice.json`이다. 설치 상태와 비용을 먼저 확인한다. GPU에서는 짧은 시험 후 같은 64샘플, 그다음 예산 안에서 128 또는 256샘플을 비교한다. 배경·재질·카메라와 색관리를 고정한다.
5. `scripts/bake.py`는 14샘플로 `.work/courtyard.png`를 쓰며 `scripts/pack_bake.py`는 웹 자산을 바꾼다. 84×84 타일, 한 변 18px, 총 1512×1512 규약을 유지한다. 직접광과 AO 중복을 피하고 타일 경계와 원거리 반복을 검사한다. 고해상도 원본과 경량 웹 자산을 분리한다. 단순히 샘플을 늘려도 반복되는 창이나 어색한 수목 배치는 개선되지 않는다.
6. 새 산출물은 별도 경로에 저장한다. 미세 난간, 창 깊이, 접지 그림자, 수목 윤곽과 이동 중 번짐을 같은 구도로 비교한다. 개선이 있다면 웹에 적용하고 성능·바이트·회귀 검사를 반복한다. 미확인 역사 정보는 계속 표시한다.

## 6. 운영 경계와 다음 순서

기본 추가 비용은 **0원**이다. 환경에 RunPod 도구가 보여도 실제 GPU 할당, 유료 사용, 외부 업로드를 허가한 것은 아니다. 별도 승인 전에는 생성·기동·과금·자료 전송·배포를 진행하지 않는다. 기존 Pod 역시 사용자 소유와 사용 허가를 확인한다. 비밀값은 채팅, 로그, 코드, Vite 공개 변수에 넣지 않는다. 승인받은 실행도 작업 종료와 잔여 스토리지 비용을 확인한다. 타인의 자원이나 기존 볼륨은 건드리지 않는다.

추천 순서는 환경 진단 → CPU 호환 장치 선택과 테스트 → 승인 후 두 동 비교 → 검증한 베이크만 웹에 반영 → 실제 GPU·휴대전화 QA다. 역사 연구는 고해상도 원표 독립 판독, 주거열과 중정형 배치 검토, 초기 입면 사진 순으로 진행한다. 변경마다 `PROGRESS.md`, `QA.md`와 로컬 커밋을 남긴다.
