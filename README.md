# 정원이와 도겸이의 별빛 놀이공원

[놀이터 입장](https://sangeon-lee-git.github.io/kids-game/)

[다음 작업을 위한 개발 인수인계](HANDOFF.md)

50개월 아이가 게임을 고르고 정원이 또는 도겸이와 함께 노는 한국어 놀이공원입니다. 첫 입장 때 `아빠's make`가 잠깐 흘러갑니다. 동작 줄이기를 켠 기기에서는 이동 효과를 생략합니다.

## Git 작업 절차

새 변경은 `main`에서 바로 수정하지 않고 작업별 브랜치에서 진행합니다. 시작 전에 `git status -sb`로 기존 수정을 확인하세요. 공유 작업 사본에 다른 작업의 미커밋 변경이 있으면 별도 worktree를 사용해 그대로 보존합니다.

```powershell
$taskName = 'character-animation' # 작업에 맞게 변경
git fetch origin main
git worktree add -b "work/$taskName" "../kids-game-$taskName" origin/main
cd "../kids-game-$taskName"
git status -sb
```

작업 브랜치에서 기획 검토, 구현, 검증, 커밋을 마친 뒤 브랜치를 푸시하고 PR 또는 검토된 병합으로 `main`에 반영합니다. GitHub Pages는 `main`을 게시하므로 병합 후 [Actions](https://github.com/sangeon-lee-git/kids-game/actions)에서 배포 결과를 확인합니다. 다른 작업의 변경은 함께 커밋하지 않습니다. Codex 작업 규칙은 [AGENTS.md](AGENTS.md)에 있습니다.

## 게임별 기획서

게임 이름을 누르면 놀이 목표, 실제 문제 예시, 힌트와 완료 조건, 검토할 장면을 볼 수 있습니다. 새 기능과 규칙 변경은 해당 기획서를 먼저 수정하고 사용자 검토 후 구현합니다. [기획 검토와 구현 순서](HANDOFF.md#기획-검토와-구현-순서)

| 구역 | 기획서 | 게임 폴더 |
| --- | --- | --- |
| 한글 | [숲속 별빛 대전](games/hangul/battle/DESIGN.md) | [battle](games/hangul/battle/) |
| 한글 | [한글 짝꿍 카드](games/hangul/pairs/DESIGN.md) | [pairs](games/hangul/pairs/) |
| 숫자 | [반짝별 세기](games/numbers/count/DESIGN.md) | [count](games/numbers/count/) |
| 숫자 | [칙칙폭폭 숫자 기차](games/numbers/train/DESIGN.md) | [train](games/numbers/train/) |
| 추론 | [알록달록 꽃길](games/inference/pattern/DESIGN.md) | [pattern](games/inference/pattern/) |
| 추론 | [꼬마 동물 탐정](games/inference/detective/DESIGN.md) | [detective](games/inference/detective/) |
| 사고력 | [쏙쏙 바구니](games/thinking/basket/DESIGN.md) | [basket](games/thinking/basket/) |
| 사고력 | [별 보물 길찾기](games/thinking/trail/DESIGN.md) | [trail](games/thinking/trail/) |

<a id="new-game-plans"></a>
## 새 대전 게임 8종

네 구역에 두 게임씩 추가해 총 16개 놀이를 제공합니다. 새 게임 여덟 개는 모두 [대전 액션 공통 규칙](HANDOFF.md#new-battle-games)에 따라 정답으로 공격하고 오답은 방패로 막습니다. 다섯 번째 정답에 별빛 파동을 쓰고 완료 도장을 받습니다.

| 구역 | 새 게임 기획서 | 익힐 것 |
| --- | --- | --- |
| 한글 | [글자 블록 대전](games/hangul/blocks/DESIGN.md) | 자음과 모음 합치기 |
| 한글 | [낱말 조각 대전](games/hangul/word-pieces/DESIGN.md) | 두 글자 순서 |
| 숫자 | [별 무리 대전](games/numbers/more-less/DESIGN.md) | 더 많고 적음 비교 |
| 숫자 | [별 합체 대전](games/numbers/star-combine/DESIGN.md) | 두 무리 합치기 |
| 추론 | [그림자 대전](games/inference/shadows/DESIGN.md) | 윤곽 보고 맞히기 |
| 추론 | [이야기 순서 대전](games/inference/story-order/DESIGN.md) | 원인과 다음 장면 |
| 사고력 | [척척 도구 대전](games/thinking/tools/DESIGN.md) | 물건의 쓰임 |
| 사고력 | [그림 조각 대전](games/thinking/picture-pieces/DESIGN.md) | 부분과 전체 |

[설치형 웹앱 PWA](HANDOFF.md#pwa-plan)로 홈 화면에 추가하고, 저장을 마친 뒤에는 오프라인으로 놀 수 있습니다.

## 공통 캐릭터와 게임 관리

[shared/park.js](shared/park.js)에서 캐릭터, 각자의 애착인형, 놀이 목록과 경로를 관리합니다. 정원이는 토끼 인형, 도겸이는 강아지 인형을 데리고 갑니다. 모든 그림은 [shared/characters](shared/characters/)에 한 번씩 저장합니다.

각 게임 폴더에는 바로 열 수 있는 `index.html`과 해당 게임의 문제·규칙을 담은 `game.js`가 있습니다. 기본 숫자·추론·사고력 여섯 게임은 [공통 진행 화면](shared/play.js), 새 대전 여덟 게임은 [공통 대전 진행](shared/battle-play.js)과 [문제 그림](shared/battle-art.js)을 사용합니다. 이전 [한글 놀이터](https://github.com/sangeon-lee-git/test)에서 옮겨온 두 한글 게임은 전투·카드 규칙을 각각 관리하고 음성, 보호자 설정과 장면 전환을 공유합니다.

모든 게임의 왼쪽 위 집 그림 버튼을 누르면 방금 놀던 구역의 게임 목록으로 돌아갑니다. 시작·완료 화면도 같은 그림 버튼을 사용합니다. 버튼 그림과 모양은 [공통 이동 코드](shared/home-nav.js)와 [공통 스타일](shared/home-nav.css)에서 관리합니다.

## 실행과 배포

루트의 `index.html`에서 시작합니다. 전체 저장소를 내려받아 같은 폴더 구조로 보관하면 로컬에서도 열 수 있습니다. 로컬 서버로 확인하려면 저장소 루트에서 `python -m http.server 8000`을 실행하고 브라우저에서 `http://localhost:8000/`을 여세요. GitHub Pages 배포 대상은 `main` 브랜치의 루트입니다.

시간제한과 오답 감점은 없습니다. 소리 설정과 완료한 놀이 도장은 브라우저의 로컬 저장소에 기록합니다.

## 설치와 오프라인 놀이

온라인으로 첫 화면을 열고 아래쪽의 **오프라인 준비 완료** 표시를 기다리세요. 필요한 그림·글꼴·두 목소리를 포함해 약 21 MB를 저장한 뒤 16개 게임을 모두 오프라인으로 사용할 수 있습니다. 저장소가 지워졌거나 저장에 실패하면 **다시 준비**로 내려받을 수 있습니다.

지원하는 브라우저에서는 **앱 설치** 또는 브라우저의 설치 메뉴를 사용합니다. iPhone·iPad에서는 공유 메뉴의 **홈 화면에 추가**를 사용하세요. 설치 기능은 HTTPS 또는 `localhost`에서 동작합니다. 설치하지 않아도 브라우저에서 게임을 즐길 수 있습니다.

새 버전을 받으면 첫 화면의 **새 버전으로 시작**이 표시됩니다. 다른 놀이공원 창을 닫은 뒤 눌러 주세요. 게임을 하는 중에는 버전을 교체하지 않으며, 완료 도장과 목소리 설정은 유지됩니다.

## 개발과 검증

사이트는 정적 파일로 실행됩니다. Node.js 20 이상과 pnpm을 사용하면 같은 하위 경로의 로컬 서버 및 브라우저 검증을 실행할 수 있습니다.

```powershell
pnpm install --frozen-lockfile
pnpm exec playwright install chromium --only-shell
pnpm serve
# http://127.0.0.1:8000/kids-game/
```

파일을 수정한 뒤 아래 순서로 확인합니다. `precache`는 배포 파일의 해시와 캐시 버전을 갱신하므로 마지막 파일 변경 후 다시 실행해야 합니다. 저장소의 줄바꿈은 `.gitattributes`를 따릅니다.

```powershell
pnpm precache
pnpm check
pnpm test:games
pnpm test:home
pnpm test:pwa
pnpm test:layout
```

브라우저 검사에는 두 캐릭터의 완료·힌트·연속 클릭·재시작, 16개 게임의 오프라인 완료, 업데이트 실패·재시도·다중 창, 320~1280픽셀 화면을 포함합니다. 스크린샷은 `.tmp/screenshots/`에 저장합니다. PR의 정적 검사도 음성 경로와 오프라인 목록의 일치를 확인합니다.

## 음성과 글꼴

첫 화면의 **목소리**에서 같은 문장을 미리 듣고 16개 게임에 쓸 목소리를 고릅니다. 기본값은 Qwen3-TTS 1.7B의 한국어 화자 소희이며, 기존 녹음보다 2반음 높였습니다. 같은 모델의 Vivian도 선택할 수 있습니다. Vivian은 한국어 대사를 경쾌하게 생성하고 1반음과 약한 고음역 보정을 더했습니다. 한글 안내와 칭찬은 아이에게 건네는 문장으로 다시 썼습니다. 게임은 미리 생성한 Ogg 파일을 재생하며, 두 화자의 실제 대사는 [음성 대본](shared/voice/sohee/lines.js)을 공유합니다. [Qwen3-TTS 모델 · Apache 2.0](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice)

기기 한국어 음성을 선택하면 운영체제 또는 브라우저의 음성 서비스를 사용합니다. 예전에 저장한 기존 목소리 선택값은 소희로 돌아갑니다. 친구를 고르는 화면에서는 안내 음성이 나오지 않습니다.

놀이공원 제목과 버튼은 주아체를 사용합니다. [글꼴 라이선스](shared/font/OFL.txt)
