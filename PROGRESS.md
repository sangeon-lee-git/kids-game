# 작업 진행 기록

## 다음 작업 · 3차 기획 승인 대기 · 2026-12-30

D:/workspace/hangul-game/kids-game-progress의 codex/difficulty-phase3에서 재개한다. 2차 구현은 35bf123, 3차 기획은 173f53d에 로컬 커밋했다. **3차 구현은 아직 시작하지 않았다.**

- [ ] 작업 폴더와 브랜치, git status -sb를 확인한다. [로드맵](docs/DIFFICULTY_ROADMAP.md)과 [공통 변경안](HANDOFF.md#난이도-개선), 아래 기획서 3개를 확인한다. 사용자 승인 전에는 구현하지 않는다. 수정 의견이 있으면 반영 후 다시 공유한다.
- [ ] 승인 후 [영어 동물 친구](games/english/animal-listen/DESIGN.md)부터 구현·검증한다. 클레이 동물 22종과 영어 음성을 추가한다. 6쌍 중 다섯 번째에 진행을 유지하고 여섯 번째에 한 번만 보상하는지, 무음·재생 실패 시 글자 단서로 풀리는지 확인한다.
- [ ] [숲속 별빛 대전](games/hangul/battle/DESIGN.md)의 36글자, 방식·보기 수·난이도 12조합을 검증한다. 320px 화면에서 집 버튼을 64×64px 이상으로 확보하고 전체 집 복귀 검사를 다시 실행한다.
- [ ] [알파벳 공룡](games/english/alphabet-dino/DESIGN.md)의 기존 범위와 전체 A–Z, 5·6쌍 부화 조건, 대소문자 발음과 유사 글자 힌트를 검증한다.
- [ ] 기존 디자인을 유지하고 1024×768·1200×900 가로부터 확인한다. 각 게임의 출제 반복·오답·설정·재시작·음성 검증 결과를 여기에 기록한다. 마지막에 전체 20개 게임의 오프라인 완주와 PWA 갱신·복구를 점검한다.

## 난이도 3차 기획 · 2026-12-30

origin/main 97617db가 2차 완료본 35bf123의 조상임을 확인하고 깨끗한 작업 폴더에서 codex/difficulty-phase3을 만들었다. 로드맵과 세 게임의 기존 기획, 설정·카드판·보상·학습 음성을 대조했다. 영어 두 게임의 5개 제한과 알파벳 범위, 숲속 게임의 보기 설정 및 320px 집 버튼을 기획에 반영했다.

- [영어 동물 친구](games/english/animal-listen/DESIGN.md)·[숲속 별빛 대전](games/hangul/battle/DESIGN.md)·[알파벳 공룡](games/english/alphabet-dino/DESIGN.md)과 [공통 변경안](HANDOFF.md#난이도-개선)을 작성했다. 두 영어 게임의 6쌍 판은 마지막 두 짝을 다섯 번째 과제로 묶는다.
- 문서 검사에서 서로 다른 동물 30종과 기존 F1 영어 8종, 한글 첫 음절 36개와 기존 F1 음절·낱말 70개, 받침 오답표 12개 목표의 자모 구성, 문서 링크와 공백을 확인했다.
- **사용자 승인 대기**. 승인 후 영어 동물 친구부터 구현·검증하고 숲속 별빛 대전과 알파벳 공룡으로 이어간다. 로컬 문서만 변경했다. 코드·그림·녹음 변경과 실제 플레이 검증, PR·병합·배포는 진행하지 않았다.

## 난이도 2차 구현 · 2026-12-30

두 기획안 승인 후 codex/difficulty-phase2의 b70c610에서 시작했다. 이야기 순서 구현·검증을 마친 뒤 글자 블록을 적용했다.

- [이야기 순서](games/inference/story-order/DESIGN.md)에서 그림책 30편·120장면(신규 114컷)을 적용했다. 고정 우산 오답을 없애고 단계별 장면 수와 힌트를 바꿨다. 시트의 열 계산을 바로잡고 씨앗·비·빨래·종이배 장면을 보완했다. 900개 보기 조합을 확인했다.
- [글자 블록](games/hangul/blocks/DESIGN.md)은 공작소와 자동차 변신을 유지하고 단계별 12개씩 총 36개 낱말과 신규 그림 30개를 적용했다. 전 음절 재조합, 중간 정답 표시와 컵케이크 받침 힌트를 확인했다.
- [2차 검사](scripts/test-phase-two.cjs)에서 게임별 각 단계 1,000판씩 총 6,000판의 반복과 보기 구성을 검사했다. 1024×768·1200×900·1280×800 가로 및 320×844·390×844 세로에서 완주·재시작을 확인했다. 오답 후 진행 유지, 집 복귀, 설정, 다시 듣기와 키보드도 확인했다. 실제 태블릿과 아동 대상 검증은 남아 있다.
- 두 화자 안내 68개와 F1 학습 48개를 추가하고 청취했다. 국·밥·공룡·시계와 자동차·하마·거미·컵케이크 발음을 보정했다. Windows 녹음 파일 교체 실패에 제한된 재시도를 적용하고 단위 검사 3건을 통과했다. 가방과 감자의 키 앞부분이 같아 음성 검색 검사를 실제 일치 목록과 대조하도록 고쳤다. 검토 화면 330문장, 대전 154개 디코딩·클리핑, F1 183개 및 녹음 목록 검사 통과.
- 플레이 검사 394건과 이야기 보상·조작·정답 효과·음성 정책·콘텐츠·장난감 보드 통과. 오프라인 목록 623c11e640cf3dc3(1,080개 파일), 20개 게임 오프라인 완주 등 96건과 설치 실패·저장소 삭제 후 복구를 확인했다.
- 전체 집 복귀 검사에서 배경 그림 링크도 누르도록 보완했다. 두 대상 게임은 통과했다. 별도 숲속 별빛 대전(battle)은 320px에서 집 버튼이 44×44px여서 64px 기준에 미달한다. 전체 검사는 이 항목에서 실패했으며 해당 게임 수정은 3차 검토로 남겼다. 이번 작업은 로컬 검증까지이며 PR·병합·배포는 하지 않았다.

## 난이도 2차 기획 · 2026-12-30

1차 구현 2e86779를 보존한 codex/difficulty-phase2에서 시작했다. 원격 main 97617db는 기준 커밋의 조상이며 시작 시 변경은 없었다. 기존 이야기 5편의 마지막 오답과 글자 6개의 두 단계 조립, F1 음성 목록을 확인했다. [이야기 순서](games/inference/story-order/DESIGN.md)·[글자 블록](games/hangul/blocks/DESIGN.md)과 [공통 검토안](HANDOFF.md#난이도-개선)을 작성했다.

- 문서 검사에서 30편 × 4장면, 서로 다른 첫 음절 36개와 도전 12개의 받침, 링크 대상 24건, git diff --check를 확인했다. F1 학습 음성은 72개 중 24개가 기존 목록에 있다.
- **기획 당시 승인 대기, 이후 두 기획안 승인 완료**. 1차 브랜치는 그대로 남아 있다. 이번 단계는 로컬 문서만 작성했으며 코드·그림·녹음 변경, 플레이 검증, PR·병합·배포는 하지 않았다.

## 난이도 1차 구현 · 2026-12-29~30

두 기획안 승인 완료. 별 합체 세 단계와 두 화자 질문 4개, 공통 최근 기록·힌트를 구현했다. 단계별 1,000판 생성, 1024×768 도전·320×844 쉬움·1280×800 보통 완주, 두 캐릭터 기본판과 대전 음성 86개 디코딩 통과. 그림 조각도 24종과 세 단계를 구현했다. 2026-12-30 · 두 게임 총 6,000판과 오프라인 20개 게임·90개 검사 통과. 네 녹음 청취 완료. 완성본과 집 버튼, 빈칸 단서와 로켓의 겹침을 조정하고 재검사했다.

- [별 합체](games/numbers/star-combine/DESIGN.md)와 [그림 조각](games/thinking/picture-pieces/DESIGN.md) 로컬 구현 완료. 오프라인 버전 8843077a7ca58a77, 904개 파일. 신규 WebP 19개와 질문 녹음 4개를 포함한다.
- 720개 배치·2,064단계의 태블릿 렌더링 자동 검사, 정적·콘텐츠·음성 정책·점검 화면·정오답·이야기·조작·게임 플레이 394개 검사와 PWA 복구 통과. 직접 화면 검토는 대표 장면에 한정했다.
- PR·병합·배포 전이다. 다음은 실기기에서 큰 수 터치와 유사 조각 구별을 검토하고 배포 여부를 결정하는 단계다. 이후 [로드맵](docs/DIFFICULTY_ROADMAP.md) 2차는 이야기 순서와 글자 블록 기획부터 시작한다.

## 난이도 1차 기획 · 2026-12-29

codex/difficulty-roadmap · 0c718e5에서 재개. origin/main 97617db와 기준 일치, 시작 시 변경 없음. 두 game.js와 공통 출제·음성·설정, 테스트를 대조했다. 별 쉬움은 순서를 합쳐도 6쌍이며, 그림 원본은 한 장당 512×512다. 로드맵 조합 수를 바로잡고 [별 합체](games/numbers/star-combine/DESIGN.md)·[그림 조각](games/thinking/picture-pieces/DESIGN.md)와 [공통 변경안](HANDOFF.md)을 작성했다. 단계별 후보 6·25·75쌍을 열거하고 추가 링크 대상 15건과 git diff --check를 확인했다. 로컬 문서 단계로 사용자 승인 대기 중이다. 의견이 있으면 기획서부터 수정해 다시 공유한다. 승인 후 두 게임의 출제 및 테스트가 현재 문제를 식별하는 방식부터 작업한다. 코드·자산 변경, 플레이 검증, PR·병합·배포는 하지 않았다.

## 난이도 개선 계획 · 2026-12-29

PR #30 병합·배포 및 공개 파일 56개 대조 완료. codex/difficulty-roadmap에서 [7개 게임 개선 계획](docs/DIFFICULTY_ROADMAP.md)과 [재개 프롬프트](docs/NEXT_DIFFICULTY.md)를 로컬에 작성했다. 기존 규칙을 확인하고 문서 링크를 검사했다. 다음은 별 합체·그림 조각 DESIGN.md 작성과 사용자 검토다. 난이도 변경은 미구현이며 이번 문서는 PR·배포 전이다.

## 세 게임 통합 · 2026-12-29

codex/felt-tools에 원목 그림 조각, 클레이 별 합체, 펠트 척척 도구를 통합했다. 도구는 생활 상황 32개, F1 질문 32개, 기본 보통과 도전 두 번 전달을 적용했다. 1,500개 배치와 예비 배치, 세 단계 전달, 두 기존 게임의 양쪽 캐릭터 완주, 음성 정책과 점검 화면, 조작, 오프라인 20개 완주와 PWA 85개 검사 통과. 최종 로컬 버전 a59c78acd6ecaa0e. [PR 및 병합 상태](https://github.com/sangeon-lee-git/kids-game/pulls?q=is%3Apr+head%3Acodex%2Ffelt-tools) · [배포 기록](https://github.com/sangeon-lee-git/kids-game/deployments)

## 원목 퍼즐과 클레이 우주 · 2026-12-29

codex/wood-clay-games에서 승인된 두 화면의 기획을 기록했다. 원목 그림 조각과 4안 클레이 별 합체 구현 완료. 1024×768, 390×844에서 두 캐릭터 완주와 재시작, 320×844 및 1280×800 배치, 로컬 파일 실행, 정오답, 이야기 보상, 20개 오프라인 완주와 PWA 85개 검사를 확인했다. 버전 bd9de16632d3d4af. 로컬 검토 단계이며 PR·배포 전이다.

## 작업 현황 · 2026-12-29

- codex/f1-learning에서 Supertonic 3 F1 학습 발음 103개를 제작하고 20개 게임 공통 재생과 [점검 목록](voice-review.html?voice=f1)에 연결했다. 전 항목 청취 후 열셋과 하를 재녹음했다. 20개 음성 정책, 오프라인 완주 및 PWA 85개 검사, 녹음 691개 정적 검증 통과. 버전 8aacccb244ab9ef1. 사용자 검토 및 배포 승인 완료. [PR과 main 병합 상태](https://github.com/sangeon-lee-git/kids-game/pulls?q=is%3Apr+head%3Acodex%2Ff1-learning) · [Pages 배포 이력](https://github.com/sangeon-lee-git/kids-game/deployments) · [공개 F1 점검 목록](https://sangeon-lee-git.github.io/kids-game/voice-review.html?voice=f1)

### 배포 완료 · PR #28

- codex/game-feedback에서 확정된 음성 정책 6cd17d5를 포함하고 [게임별 연출 검토안](HANDOFF.md)을 20개 기획서에 기록했다. 검토 승인 후 공통 연출과 게임별 효과음을 구현했다. 두 캐릭터 40회 완주, 20개 음성 정책 검사, 85개 PWA 검사와 오프라인 완주 통과. [PR #28](https://github.com/sangeon-lee-git/kids-game/pull/28)을 열고 태블릿 1024×768, 휴대폰 390×844, PC 1366×900에서 정오답 표시를 확인했다. 숲속 별빛 대전 가장자리, 이야기 순서 화살표, 동물 친구 중복 체크, 동물 탐정 표시 위치를 보정했다. 오프라인 버전 ef7b3509989de898. [main 병합 확인](https://github.com/sangeon-lee-git/kids-game/pull/28) · [Pages 배포 확인](https://github.com/sangeon-lee-git/kids-game/deployments)

### 이전 단계 · 음성 정책 확정 전

- 전체 20개 게임 [공통 음성 정책](HANDOFF.md) 적용. codex/learning-voice-policy에서 로컬 검토 중. 기본 학습 음성만, 전체 음성, 효과음만, 전체 무음. 한글 단독 발음은 기기 한국어 음성을 사용하므로 태블릿에서 청취 확인이 남았다.
- 20개 게임 시작 음성 호출과 설정 전환 검사, 영어 게임 검사, 콘텐츠 및 정적 검사, PWA 목록 검증 통과. 오프라인 버전 4411cc53c5dc5a2a. PR 및 배포 전.
- 이야기 순서 대전 집 버튼 수정은 별도 codex/story-home-size 브랜치에 보존했다.

## 이전 기록 · 2026-12-28

그림책 5개와 픽셀 1개를 배포했다. [영어 동물 친구 · 클레이 동물원](games/english/animal-listen/DESIGN.md)은 배포 승인을 받았다.

| 작업 | 확인한 상태 | 이어서 할 일 |
|---|---|---|
| 영어 동물 친구 | codex/animal-clay-game · 짝짓기, 오프라인 두 캐릭터 완주 및 음성 재생 확인 · PWA 89a1d227a6422ea5 | [공개 게임](https://sangeon-lee-git.github.io/kids-game/games/english/animal-listen/) · [배포 이력](https://github.com/sangeon-lee-git/kids-game/actions) |
| 이야기 순서 대전 | 320px에서 집 버튼 약 58×57px로 전체 홈 검사 중단 | 별도 작업에서 64px 기준과 배치 점검 |
| 신규 게임 10개 | `codex/ten-more-game-plans`에 미커밋 기획서와 조작 방식 문서가 있음 | 보류 중. 재개 시 해당 작업 폴더에서 변경 내역부터 확인 |

## 최근 완료

- 2026-12-28 · [PR #26](https://github.com/sangeon-lee-git/kids-game/pull/26) 숲속 별빛 대전 main 병합 및 [배포](https://github.com/sangeon-lee-git/kids-game/actions/runs/52310697475) 완료. 오프라인 다섯 기술과 결말 확인. 실기기 음량 비교는 미확인.

- 2026-12-27 · [PR #25](https://github.com/sangeon-lee-git/kids-game/pull/25) — UI 스타일 목록 main 병합과 배포 완료.

- 2026-12-27 · [PR #24](https://github.com/sangeon-lee-git/kids-game/pull/24) — 글자 블록 대전 공작소의 가로·세로 배치, 힌트, 5단계 변신 확인. main 병합과 [배포](https://github.com/sangeon-lee-git/kids-game/actions/runs/52122344607) 완료. PWA 521a9d438262fb7a 준비 후 오프라인 재실행 확인.

- 2026-12-27 · [PR #23](https://github.com/sangeon-lee-git/kids-game/pull/23) — 꽃길·기차·공룡·이야기 [가로 배치](shared/storybook/tablet.css) 검토 완료. PWA 버전 `c16d1a5cdbbe862d`. [main 배포 이력](https://github.com/sangeon-lee-git/kids-game/actions/workflows/pages/pages-build-deployment?query=branch%3Amain)

- 2026-12-27 · 꽃길·기차·공룡·이야기의 가로 화면을 Chromium에서 1200×900 및 1024×768로 각각 다섯 문제씩 진행했다. 1280×720 첫 화면도 확인했다. 390×844 세로 화면에서 꽃길은 기존처럼 스크롤이 필요하다.

- 2026-12-27 · [PR #22](https://github.com/sangeon-lee-git/kids-game/pull/22) — 태블릿 가로 화면 기준과 진행 기록 갱신 절차를 [공통 지침](AGENTS.md)에 통합했다. 새 게임 기획서 양식과 README 링크를 반영했다. 기존 게임 화면은 변경하지 않았다.

- 2026-12-24 · [이야기 순서 대전](games/inference/story-order/DESIGN.md) — 다섯 이야기 삽화와 펼친 책, 필름 보상 적용. 소리·설정 버튼 수정 후 [PR #21](https://github.com/sangeon-lee-git/kids-game/pull/21) 검사 통과 및 병합. [Pages 배포](https://github.com/sangeon-lee-git/kids-game/actions/runs/51479745380) 성공, 삽화 응답과 PWA 버전 `68c597d26951b555` 확인.
- 그림책 UI 배포 완료 4/20개 — [알록달록 꽃길](games/inference/pattern/DESIGN.md), [숫자 기차](games/numbers/train/DESIGN.md), [알파벳 공룡](games/english/alphabet-dino/DESIGN.md), 이야기 순서 대전.

## 갱신 방법

진행 중인 작업은 위 표에서 해당 행을 갱신한다. 다음 사람이 바로 시작할 수 있도록 첫 행동과 관련 파일, 승인 대기나 차단 사유를 적는다. 완료한 작업은 날짜와 확인 근거를 붙여 최근 완료로 옮긴다. 상세 기획과 검증 내역은 게임별 DESIGN.md 또는 [인수인계 문서](HANDOFF.md)에 연결한다.
