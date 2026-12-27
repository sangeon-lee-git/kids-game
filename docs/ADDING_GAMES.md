# 게임을 추가하는 순서

[UI 스타일 목록](UI_STYLES.md)에서 기존 화면과 후보를 비교하고 선택한 스타일을 기획서에 적는다. 첫 시안은 **태블릿 가로 화면**으로 만든다. 기획서에 가로 화면의 문제·삽화·조작 영역 배치와 모바일 세로 화면 및 PC에서 달라지는 점을 적는다.

게임 등록 원본은 [`config/games.json`](../config/games.json)이다. 첫 화면 목록, 입장권 그림, 실행 HTML, [게임별 기획서 목록](GAMES.md), 검사 대상은 이 원본에서 이어진다. 생성 파일을 직접 수정하지 않는다.

## 1. 기획서 작성과 사용자 검토

새 작업 브랜치에서 다음 명령으로 게임 폴더와 `DESIGN.md`만 만든다. 이 단계는 놀이 목록을 바꾸지 않는다.

```powershell
pnpm game:new --area numbers --id number-bridge --name "숫자 다리 대전"
```

구역은 `hangul`, `numbers`, `inference`, `thinking`, `english` 중에서 고른다. 게임 ID는 영문 소문자·숫자·하이픈으로 만들고 전체 게임에서 중복되지 않게 한다. 그림·안내 문장·아이의 조작·정답과 오답 반응·검토할 장면을 기획서에 적어 사용자에게 보여 준다. **사용자 승인 후** 다음 단계로 간다.

새 게임 기획 시 [조작 방식 목록과 개발 기준](INTERACTION_PATTERNS.md) 및 [현재 분포](GAMES.md#조작-방식-분포)를 확인한다. 신규 조작에 적합한 UI·완료 조건·오답 검증을 기획서에 명시한다.

## 2. 승인된 게임의 기본 코드 생성

```powershell
pnpm game:init --area numbers --id number-bridge --approved
```

기본 진행 방식은 `battle`이다. 기존 숫자·추론·사고력의 선택형 진행을 쓸 때는 `--engine lesson`을 지정한다. `--approved`는 앞서 받은 기획 승인을 확인하는 입력이며 승인 자체를 대신하지 않는다. 기존 실행 파일이나 등록된 ID는 덮어쓰지 않는다.

생성 결과는 `game.js`, 등록 항목, 실행 `index.html`이다. 코드에는 동작하는 예제가 들어가므로 승인한 문제와 그림으로 바꾼다. 등록 항목의 설명·학습 항목·입장권 그림도 맞춘 뒤 `scaffold: true`를 제거한다. 이 표시가 남으면 배포 전 검사가 실패한다.

## 3. 등록 정보와 공통 파일 관리

| 항목 | 의미 |
| --- | --- |
| `id`, `area` | 게임 주소와 완료 도장 키의 기준. 이미 배포한 ID는 유지한다. |
| `name`, `description`, `skill` | 이름, 입장권 설명, 학습 항목 |
| `art` | 입장권 그림의 로컬 HTML/SVG 표현. 기존 항목의 작성 형태를 참고한다. |
| `interaction` | 아이가 직접 하는 주 조작 ID. `config/interactions.json`의 등록 유형과 일치해야 한다. |
| `engine` | `battle`, `lesson`, 또는 기존 한글 게임용 `hangul-battle`·`hangul-pairs` |
| `test` | 이 게임을 브라우저에서 끝까지 푸는 검사 방식 |

공통 HTML은 `templates/games/<engine>.html`, 공통 파일 로딩 순서는 `scripts/build-games.cjs`에서 관리한다. 기존 한글 두 게임의 긴 본문도 해당 템플릿에서 수정한다. 새 게임 초기 코드 예제는 `templates/games/<engine>-game.js`에 있다. 첫 화면의 공통 머리말은 루트 `index.html`에 있다.

`shared/game-catalog.js`, 각 게임의 `index.html`, `docs/GAMES.md`, `precache-manifest.js`는 생성 결과다. 코드나 등록 정보를 바꾼 뒤 `pnpm build`로 함께 갱신한다. `pnpm check`는 생성 파일 불일치, 등록 누락, 잘못된 구역·ID·검사 방식, 누락된 그림·대본 녹음을 확인한다.

## 4. 브라우저 검사 방식

### 이야기 보상을 사용하는 게임

등록 항목에 `reward`를 지정하면 다섯 단계 이야기 무대를 사용한다. 지원 유형과 문구는 `shared/story-rewards-data.js`에서 확인한다. 영어 게임의 연출은 `dino-hatch`, `zoo`, `rainbow`, `airplane`이다. `battle`·`lesson` 진행기에 자동 연결되며, 기존 한글 두 게임도 같은 연출기를 사용한다. 기존 등록 항목의 완료 기록은 유지된다.

문제의 정답 판정은 게임 코드가 담당하고, 공통 진행기가 한 문제 완료마다 이야기 단계를 한 번 올린다. 여러 번 움직여야 하는 길찾기는 경로를 끝냈을 때 `success()`를 호출한다. 중간 이동에서는 이야기 단계를 올리지 않는다. 시작·단계 변화·완료·초기화는 `shared/story-rewards.js`, 단계 문구와 아이콘은 `shared/story-rewards-data.js`, 그림 동작은 `shared/story-rewards.css`에서 관리한다. 실행 HTML에 필요한 파일은 `pnpm build:games`가 자동으로 넣는다.

새 이야기 유형을 만들 때는 먼저 기획 승인을 받고 여섯 장면(시작+다섯 완료), 다섯 진행 아이콘, 결과 문구·버튼과 SVG를 작성한다. `scripts/lib/catalog.cjs`의 지원 목록과 `shared/story-scenes.js`의 장면 목록을 확장한다. 단계 대사는 `story/<유형>-0`부터 `-5`까지이며 `lines.js`와 일치해야 한다. 두 화자의 녹음을 생성한 뒤 `pnpm test:stories`, `pnpm test:content`, `pnpm check`, `pnpm test:pwa`로 확인한다. `pnpm test:games`는 학습 규칙과 설정을, `pnpm test:stories`는 장면 진행·오답·연속 클릭·중간 이동·재시작·카드 설정·세 판 뒤 쉬어 가기를 검사한다.

완성한 문제를 그림에 남기려면 게임의 `activity.storyDetail(q)`에서 `{label, icon}`을 반환한다. 낱말 책과 동물 지도는 이 값을 안전한 텍스트로 표시한다. 진행기는 정답 확정 때만 이를 전달한다. `StoryRewards.create(kind, hero, {total})`의 `total`은 기본 5이며 카드처럼 2~3단위인 게임은 실제 완료 수를 `update(n)`에 전달한다. `voice(n)`은 그 완료 수에 맞는 대사를 고르고 `result()`는 수집한 내용과 최종 장면을 복제한다. 새 판은 `update(0)`으로 초기화한다.

### 문제 데이터와 음성

영어 구역은 `EnglishActivity.create(mode, source)`를 사용할 수 있다. `letters`는 알파벳 범위를, `animals`·`colors`는 듣기 문제를, `words`는 그림과 보기별 발음 듣기를 제공한다. 각 항목을 `[영어 단어, 그림 또는 색상, 한글 뜻]`으로 등록한다. 영어 학습 녹음은 `english/<키>`를 사용하며 이 그룹은 영어 생성 설정 및 `en-US` 기기 음성을 적용한다. 나머지 그룹은 기존 한국어 설정을 유지한다. 짧은 발음의 개별 합성 입력이나 시드 조정은 `config/english-pronunciation.json`에 화자/음성 키별로 기록한다. 학습용 영어 녹음은 한국어 이야기 보상 녹음과 함께 PWA에 포함되며, `scripts/test-english-games.cjs`에서 발음 연결과 설정·복습을 검사한다.

문제 데이터는 `pnpm test:content`로 전체 문제를 확인한다. 공통 대전에는 최소 다섯 문제와 고유 ID·안내 문장·결과 이름·음성 키·정답이 필요하다. 보기 키는 중복되지 않아야 하며 정답이 보기 안에 있어야 한다. 등록되지 않은 그림 키와 음성 키는 오류로 표시된다. 임의로 생성하는 문제는 생성 가능한 범위의 예외 상황도 게임별 검사에서 확인한다.

대본을 변경한 뒤 `python scripts/voice_generation.py --check`로 갱신할 녹음을 찾는다. 실제 생성에는 `--engine`, `--model`, `--ffmpeg` 경로를 제공하며, 특정 묶음만 생성하려면 `--group battle`처럼 지정한다. 두 화자의 대본·설정·파일 해시가 일치하는 녹음은 건너뛴다. 모델이나 화자·인코딩 설정은 `config/voice-generation.json`에 기록한다. `config/voice-recordings.json`의 기존 녹음 이력은 도입 시점의 대본과 파일을 기준으로 연결한 초기 기록이며, 이후 생성 완료 때 자동 갱신한다.

이미지 추가 후 `pnpm images:optimize`로 픽셀이 동일한 PNG만 무손실 압축할 수 있다. 실행 후 `pnpm build`를 실행해 오프라인 해시를 갱신한다. PWA 업데이트는 이전 캐시의 실제 내용 해시를 확인해 같은 파일을 복사하고, 변경됐거나 손상된 파일을 내려받는다.

검사는 등록 목록에서 모든 게임을 찾는다. 게임을 추가할 때 검사 배열이나 전체 게임 수를 수정하지 않는다.

| `test.driver` | 적용 대상 |
| --- | --- |
| `interaction` | 공통 직접 세기·순서 완성·카드 짝·격자 이동, 실제 UI 조작 검사 |
| `battle-choice` | 문제 ID에 대응하는 `answer`를 한 번 고르는 기본 대전 |
| `battle-steps` | 낱말 조각처럼 `.word-slot.filled` 수에 따라 `answer` 배열을 순서대로 고르는 대전 |
| `battle-compare` | 별 무리처럼 좌우 별 수가 바뀌는 수량 비교 대전 |
| `lesson` | 공통 학습 진행의 선택형 또는 여러 단계 선택 |
| `hangul-battle`, `hangul-pairs` | 기존 한글 대전과 카드 맞히기 |
| `custom` | 위 방식으로 설명할 수 없는 새 조작 |

독특한 조작은 해당 게임 폴더에 `test.cjs`를 두고 `test: { "driver": "custom", "file": "test.cjs" }`로 등록한다. 이 파일은 `async complete(page, game)`을 내보내 실제 UI를 조작해 완료 화면까지 진행한다. 공통 검사가 시작 화면, 완료 화면·도장, 집 버튼과 같은 구역 복귀를 확인한다. 등록되지 않은 검사 방식은 실패한다. 공통 상태나 도장을 직접 조작해 검사를 통과시키지 않는다.

```powershell
pnpm build
pnpm check
pnpm test:content
pnpm voice:check
pnpm test:authoring
pnpm test:smoke
pnpm test:games
pnpm test:home
pnpm test:pwa
pnpm test:layout
```

`test:smoke`는 등록된 모든 게임을 모든 캐릭터로 완료한다. `test:games`는 기본 대전 검사 방식들의 오답·힌트·연속 클릭·재시작을 자세히 확인한다. `custom` 게임의 고유 예외 상황은 자기 검사에서 다룬다. `test:authoring`은 임시 복제본에 게임을 하나 추가해 생성·검사·오프라인 놀이까지 확인하고 임시 복제본을 지운다. 테스트용 게임은 제품 목록에 남지 않는다.

PR에서 생성 파일·정적 경로 검사, 추가 흐름 검사, 전체 게임 기본 플레이 검사를 실행한다. 실패 화면은 GitHub Actions의 첨부 파일에서 확인한다. 나머지 상세 검사와 기획서의 검토 장면은 배포 전에 확인하고 결과를 기록한다.
