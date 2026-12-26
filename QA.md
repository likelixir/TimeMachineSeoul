# 검증 기록

## 골목 원형 01 · 01:23 UTC

시스템 Chromium 156.0.8078.79, Linux, CPU SwiftShader, 1440×810, DPR 1, High. 시선 높이 1.60m. 2동의 형상만 생성한 단계다. `node scripts/slice.mjs 01 front rear` 실행. 오류 0건. 첫 동기식 픽셀 확인까지 약 12.1초. 다음 시점 2.92·2.56초. 정지 이미지 품질을 이동 중 그대로 유지하기에는 느리다.

- [골목](docs/iterations/01/street.png) · [발코니](docs/iterations/01/front.png) · [출입구](docs/iterations/01/rear.png) · [원자료](docs/iterations/01/stats.json)
- 5개 층과 철제 난간의 깊이, 판상동 전면·후면 차이를 확인했다. 1996년 사진보다 창이 균일하고 벽과 땅의 접점이 평평하다. 나무 아래 풀의 모양이 일정하며 보도 양옆에 듬성듬성 뜬 것처럼 보인다. 구름이 지나치게 흐리다.
- 다음 검증은 접촉 음영, 지표 재료, 창호 깊이, 보도 접근로, 고정 시점의 톤매핑을 비교한다. 움직임 중에는 별도 부하 측정이 필요하다.
