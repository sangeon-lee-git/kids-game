# 작업 진행 기록

## 이어서 할 일 · 2026-12-24

현재 배포본은 `main`의 `74c6899`이다. 다음 화면 작업은 **태블릿 가로 화면 우선**으로 진행한다. 기존 그림책 게임 4개의 가로 배치 개편은 제안 단계이며 첫 대상은 아직 정하지 않았다.

| 작업 | 확인한 상태 | 이어서 할 일 |
|---|---|---|
| 진행 기록 | `codex/work-progress`에서 이 문서와 작업 지침 작성 | 공통 지침을 공유하려면 main에 반영 |
| 태블릿 가로 기준 | `codex/tablet-landscape-guide`의 `766828c`에 지침과 기획서 양식만 로컬 커밋 | main 반영 시 AGENTS.md에 두 지침 모두 유지 |
| 신규 게임 10개 | `codex/ten-more-game-plans`에 미커밋 기획서와 조작 방식 문서가 있음 | 보류 중. 재개 시 해당 작업 폴더에서 변경 내역부터 확인 |

## 최근 완료

- 2026-12-24 · [이야기 순서 대전](games/inference/story-order/DESIGN.md) — 다섯 이야기 삽화와 펼친 책, 필름 보상 적용. 소리·설정 버튼 수정 후 [PR #21](https://github.com/sangeon-lee-git/kids-game/pull/21) 검사 통과 및 병합. [Pages 배포](https://github.com/sangeon-lee-git/kids-game/actions/runs/51479745380) 성공, 삽화 응답과 PWA 버전 `68c597d26951b555` 확인.
- 그림책 UI 배포 완료 4/20개 — [알록달록 꽃길](games/inference/pattern/DESIGN.md), [숫자 기차](games/numbers/train/DESIGN.md), [알파벳 공룡](games/english/alphabet-dino/DESIGN.md), 이야기 순서 대전.

## 갱신 방법

진행 중인 작업은 위 표에서 해당 행을 갱신한다. 다음 사람이 바로 시작할 수 있도록 첫 행동과 관련 파일, 승인 대기나 차단 사유를 적는다. 완료한 작업은 날짜와 확인 근거를 붙여 최근 완료로 옮긴다. 상세 기획과 검증 내역은 게임별 DESIGN.md 또는 [인수인계 문서](HANDOFF.md)에 연결한다.
