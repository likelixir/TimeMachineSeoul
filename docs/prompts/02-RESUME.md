# 프롬프트 2 · 새 Codex 작업에서 개발 재개

저장된 TimeMachineSeoul 환경과 `likelixir/TimeMachineSeoul`의 `main`을 선택한다. 저장소 루트의 HANDOFF.md를 사용한다. 첫 작업의 RUNPOD-STATUS.md가 있으면 비밀값을 제외하고 첨부한다. 아래 블록을 붙여넣는다.

```text
TimeMachineSeoul의 다음 개발 작업을 시작해 줘. 이전 대화에 의존하지 말고 저장소 루트의 HANDOFF.md를 먼저 읽어. 없으면 첨부본이나 원격 main에서 가져와. 첨부본과 저장소 문서가 다르면 커밋과 파일을 대조해. 문서가 어디에도 없으면 README.md, RECONSTRUCTION.md, SOURCES.md, PROGRESS.md, QA.md와 docs/EVIDENCE.md에서 기준을 복구하고 누락을 알려줘. RUNPOD-STATUS.md가 있으면 참고하되 실제 현재 환경을 다시 확인해.

새 작업에서 지정한 목표를 우선해. 별도 주제가 없으면 1970~1974년 잠실섬과 물길의 근거 보강과 같은 카메라 비교 개선부터 진행해. 1975년 계획 전시는 첫 화면으로 유지해. 계획에서 멈추지 말고 구현, 테스트, 시각 검증, 기록까지 마쳐.

1. https://github.com/likelixir/TimeMachineSeoul 의 최신 main을 확인하고 작업공간에 없으면 가져와. git status -sb, git log -1 --oneline, git ls-remote --heads origin으로 확인해. 5a840c3은 물길과 자동 배포 검증 기준이야. 이후 커밋과 미커밋 변경을 보존하고 소스 작업 브랜치에서 진행해. 강제 초기화하지 마. npm ci, node scripts/river-records.mjs, node scripts/evidence-index.mjs, npm run validate, npm run build로 기준을 확인해.

2. docs/RIVER.md와 docs/river/index.html, data/river-review.json, river-history.json, river-display.json, src/river/를 확인해. 후보 22건·16계열, 단지 좌표 비교가 포함된 버전은 전체 61자료·44계열·269항목에서 시작해. 확인·추정·연출·미확인을 구분하고 사건의 근거와 표시용 무단위 도형을 분리해. 1972년 항공사진 색인·촬영대장과 FI83983·BB0281800 도면을 우선 대조해. 권리 불명 자료는 저장·재배포하지 마. 사료 확보가 막히면 미확인으로 남기고 구현 가능한 부분을 계속해.

3. 시간 여행 → 잠실섬과 물길의 변화에서 1970년 두 물길, 1971년 4월 중순 물막이 전후와 남은 물, 1972년 잠실대교 준공 이후, 1973년 기록과 1972년 참조 표시, 1974년 현황 추정과 계획 가로를 같은 카메라로 확인해. 여섯 시점·다섯 지형을 유지하고 새 근거 없이 1973년을 보간하지 마. 광역 개념도와 1975년 도식은 나란히 비교해. 광역 지형을 실측 경계로 옮기거나 동별 위치를 확정하지 마. 추정·연출 숨기기, WebGL2와 2D 대체 화면, 모바일 가로·세로 조작, 1975년 복귀를 확인해. npm run test:e2e -- island로 물길을 먼저 검사해.

3-1. docs/SITE.md, data/site.json, data/site-osm.json, src/site/와 tests/site.*를 확인해. 3단지와 옛 송파강 비교는 별도 WGS84 지도와 모형의 지면에 두 경로 가설을 띄워. 4개 적합점과 2개 별도 비교점의 차이, 가설 간 남북 간격, 실제 물가의 미확인 오차를 구분해. 물막이 전 항공사진과 현황측량도 판독을 우선하고 OSM 귀속과 ODbL을 지켜. npm run test:e2e -- site로 검사해. 원격 main에 이 기능이 없다면 로컬 브랜치 또는 첨부 패치와 먼저 대조해.

4. .github/workflows/pages.yml을 확인해. 문서 포함 main 푸시는 GitHub Actions에서 근거 대조·validate와 Chrome E2E 네 작업을 거쳐 /TimeMachineSeoul/ 빌드를 gh-pages 루트에 자동 게시해. gh-pages에 직접 푸시하지 마. main 반영을 요청받으면 해당 SHA의 실행과 Pages 빌드를 확인하고 https://likelixir.github.io/TimeMachineSeoul/version.txt 의 소스 SHA와 공개 HTML 검증 결과를 보고해. 실패 시 테스트와 게시 중 어디에서 멈췄는지 구분해.

5. 아래 GPU 항목은 렌더 개선을 요청받은 경우에 적용해. 물길과 웹 검증은 CPU로 계속해.

5a. scripts/render_reference.py와 scripts/bake.py의 CPU 고정 및 결과 JSON의 CPU 표기를 확인해. 공통 Cycles 장치 선택 모듈을 추가해. 기본은 CPU로 유지하고 기존 위치 인자를 깨지 않도록 TMS_CYCLES_DEVICE=CPU|OPTIX|CUDA 같은 명시적 설정을 지원해. 팩토리 초기화 뒤 Blender 버전에 맞는 장치 탐색과 활성화를 수행해. GPU 모드에서 장치가 없거나 잘못된 설정이면 렌더 전에 이유를 남기고 종료해. 실제 장치, 백엔드, Blender 버전, 렌더 설정, 시간과 출력 크기를 기록해. CPU·잘못된 값·장치 없음·가짜 장치 목록을 테스트하고 실제 GPU 검증 결과와 구별해. 출력 폴더를 분리해 기존 기준 렌더와 public 자산이 자동으로 덮이지 않게 해.

5b. node scripts/export.mjs로 중간 데이터를 재생성해. docs/iterations/05/cycles.json 및 docs/screenshots/pilot-1920.png와 구도·눈높이·부품 수를 확인해. CPU로 작은 렌더와 결과 메타데이터를 검사해. 1920×1080 64샘플의 기존 CPU 372.611초는 과거 참고값이다. 동일 조건의 새 실측과 구별해. GPU가 준비되지 않았더라도 로컬에서 장치 선택, 비용 없는 모의 실행, 최소 전송 목록과 재현 명령까지 완성해.

5c. 추가 비용 기본 한도는 0원이다. RunPod 도구 연결은 유료 실행 허가가 아니다. 실제 원격 연산이나 전송에 앞서 현재 시간당 요금과 저장료, 총액 상한, 최대 실행시간, 종료 조건, 대상 GPU와 전송 파일 목록을 제시해 별도 승인을 받아. 결제·충전·외부 계정 가입은 하지 마. 저장소 전체, 사진 원본, 미확인 권리의 도판, 개인정보, Git 이력, 자격증명은 전송하지 마. 렌더에 필요한 자체 제작 장면 JSON, 관련 스크립트와 PBR·식생 파일만 검토해. 비밀을 기록하거나 공개 포트를 열지 마. 비용과 시간 제한을 지킬 수 없으면 원격 작업을 시작하지 마.

5d. 별도 승인이 실제로 주어진 경우에만 허용된 장치에서 nvidia-smi, Cycles 장치 목록, 렌더 중 GPU 사용 증거를 확인해. 640px 소량 샘플로 시험한 뒤 같은 카메라와 64샘플로 비교하고 여유가 있을 때만 128 또는 256샘플로 개선해. 준비·전송·렌더 시간과 비용을 구분해. 실패나 시간 초과 시에도 승인받은 종료 절차를 적용해. 결과 회수와 무결성 확인, GPU 사용 종료, 잔여 보관료와 자원 상태를 확인해. 기존 Pod나 볼륨을 임의 삭제하지 마.

RunPod 사용 전 HANDOFF.md 7절의 데이터 저장 및 회수 정책을 적용해. 실행별 영속 경로와 회수 시간을 확보하고, Codex Cloud로 복사해 SHA-256과 미디어 디코딩을 검증해. 검증 전 Pod 삭제는 금지해. 승인된 장기 보관 위치, 파일 목록과 해시, 재생성 명령, 다음 작업, GPU 종료 상태와 잔여 비용을 HANDOFF.md에 남겨.

6. 베이크를 변경했다면 같은 구도에서 창틀·난간·재질 반복·접촉 음영·수목을 비교해. 새 베이크는 별도 경로에서 검사하고 이중 음영이나 타일 누출이 없는 경우에만 웹 적용을 판단해. 1440×900과 390×844에서 조감도, 도보, 상가, 사진·지도 비교, 터치와 충돌을 점검해. 이동 해상도·정지 복구 시간·FPS·첫 3D 로딩·자산 용량을 기록해. 웹 성능과 오프라인 GPU 렌더 성능을 따로 보고해. npm run validate, npm run build와 npm run test:e2e를 실행해. 공개 경로 /TimeMachineSeoul/에서도 정적 빌드를 로컬로 확인해.

7. 1975년 계획과 1976년 완공, 후대 사진을 구분해. 71동·3,280가구, A~G 일곱 묶음, 개별 확정 번호 0개와 기존 근거 표시를 유지해. 새 사료 없이 동 번호·세대 평면·외관을 확정하지 마. GPU가 없을 때에도 무료 CPU 경로와 기존 한국어 전시가 작동해야 한다.

8. 변경과 검증 결과, 실패 원인, 다음 명령을 PROGRESS.md, QA.md, HANDOFF.md에 남기고 로컬 커밋해. 원격 푸시·Pages 재배포는 별도 요청 전까지 하지 마. 최종 답변은 한국어로 작성하고 전후 캡처, 확인한 장치와 측정값, 실제 비용, 제한 사항, 재현 명령을 포함해. 미실행 GPU 실험이나 예상 효과를 성공으로 보고하지 마.
```
