# 게임을 추가하는 순서

게임 등록 원본은 [`config/games.json`](../config/games.json)이다. 첫 화면 목록, 입장권 그림, 실행 HTML, [게임별 기획서 목록](GAMES.md), 검사 대상은 이 원본에서 이어진다. 생성 파일을 직접 수정하지 않는다.

## 1. 기획서 작성과 사용자 검토

새 작업 브랜치에서 다음 명령으로 게임 폴더와 `DESIGN.md`만 만든다. 이 단계는 놀이 목록을 바꾸지 않는다.

```powershell
pnpm game:new --area numbers --id number-bridge --name "숫자 다리 대전"
```

구역은 `hangul`, `numbers`, `inference`, `thinking` 중에서 고른다. 게임 ID는 영문 소문자·숫자·하이픈으로 만들고 전체 게임에서 중복되지 않게 한다. 그림·안내 문장·아이의 조작·정답과 오답 반응·검토할 장면을 기획서에 적어 사용자에게 보여 준다. **사용자 승인 후** 다음 단계로 간다.

## 2. 승인된 게임의 기본 코드 생성

```powershell
pnpm game:init --area numbers --id number-bridge --approved
```

기본 진행 방식은 `battle`이다. 기존 숫자·추론·사고력의 별 다섯 개 진행을 쓸 때는 `--engine lesson`을 지정한다. `--approved`는 앞서 받은 기획 승인을 확인하는 입력이며 승인 자체를 대신하지 않는다. 기존 실행 파일이나 등록된 ID는 덮어쓰지 않는다.

생성 결과는 `game.js`, 등록 항목, 실행 `index.html`이다. 코드에는 동작하는 예제가 들어가므로 승인한 문제와 그림으로 바꾼다. 등록 항목의 설명·학습 항목·입장권 그림도 맞춘 뒤 `scaffold: true`를 제거한다. 이 표시가 남으면 배포 전 검사가 실패한다.

## 3. 등록 정보와 공통 파일 관리

| 항목 | 의미 |
| --- | --- |
| `id`, `area` | 게임 주소와 완료 도장 키의 기준. 이미 배포한 ID는 유지한다. |
| `name`, `description`, `skill` | 이름, 입장권 설명, 학습 항목 |
| `art` | 입장권 그림의 로컬 HTML/SVG 표현. 기존 항목의 작성 형태를 참고한다. |
| `engine` | `battle`, `lesson`, 또는 기존 한글 게임용 `hangul-battle`·`hangul-pairs` |
| `test` | 이 게임을 브라우저에서 끝까지 푸는 검사 방식 |

공통 HTML은 `templates/games/<engine>.html`, 공통 파일 로딩 순서는 `scripts/build-games.cjs`에서 관리한다. 기존 한글 두 게임의 긴 본문도 해당 템플릿에서 수정한다. 새 게임 초기 코드 예제는 `templates/games/<engine>-game.js`에 있다. 첫 화면의 공통 머리말은 루트 `index.html`에 있다.

`shared/game-catalog.js`, 각 게임의 `index.html`, `docs/GAMES.md`, `precache-manifest.js`는 생성 결과다. 코드나 등록 정보를 바꾼 뒤 `pnpm build`로 함께 갱신한다. `pnpm check`는 생성 파일 불일치, 등록 누락, 잘못된 구역·ID·검사 방식, 누락된 그림·대본 녹음을 확인한다.

## 4. 브라우저 검사 방식

검사는 등록 목록에서 모든 게임을 찾는다. 게임을 추가할 때 검사 배열이나 전체 게임 수를 수정하지 않는다.

| `test.driver` | 적용 대상 |
| --- | --- |
| `battle-choice` | 문제 ID에 대응하는 `answer`를 한 번 고르는 기본 대전 |
| `battle-steps` | 낱말 조각처럼 `.word-slot.filled` 수에 따라 `answer` 배열을 순서대로 고르는 대전 |
| `battle-compare` | 별 무리처럼 좌우 별 수가 바뀌는 수량 비교 대전 |
| `lesson` | 공통 별 모으기 진행의 선택형 또는 여러 단계 선택 |
| `hangul-battle`, `hangul-pairs` | 기존 한글 대전과 카드 맞히기 |
| `custom` | 위 방식으로 설명할 수 없는 새 조작 |

독특한 조작은 해당 게임 폴더에 `test.cjs`를 두고 `test: { "driver": "custom", "file": "test.cjs" }`로 등록한다. 이 파일은 `async complete(page, game)`을 내보내 실제 UI를 조작해 완료 화면까지 진행한다. 공통 검사가 시작 화면, 완료 화면·도장, 집 버튼과 같은 구역 복귀를 확인한다. 등록되지 않은 검사 방식은 실패한다. 공통 상태나 도장을 직접 조작해 검사를 통과시키지 않는다.

```powershell
pnpm build
pnpm check
pnpm test:authoring
pnpm test:smoke
pnpm test:games
pnpm test:home
pnpm test:pwa
pnpm test:layout
```

`test:smoke`는 등록된 모든 게임을 모든 캐릭터로 완료한다. `test:games`는 기본 대전 검사 방식들의 오답·힌트·연속 클릭·재시작을 자세히 확인한다. `custom` 게임의 고유 예외 상황은 자기 검사에서 다룬다. `test:authoring`은 임시 복제본에 게임을 하나 추가해 생성·검사·오프라인 놀이까지 확인하고 임시 복제본을 지운다. 테스트용 게임은 제품 목록에 남지 않는다.

PR에서 생성 파일·정적 경로 검사, 추가 흐름 검사, 전체 게임 기본 플레이 검사를 실행한다. 실패 화면은 GitHub Actions의 첨부 파일에서 확인한다. 나머지 상세 검사와 기획서의 검토 장면은 배포 전에 확인하고 결과를 기록한다.
