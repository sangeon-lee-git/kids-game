// Generated from config/games.json by scripts/build-games.cjs.
const GameCatalog = {
  "areas": {
    "hangul": {
      "name": "한글",
      "symbol": "가",
      "color": "#ffabbb"
    },
    "numbers": {
      "name": "숫자",
      "symbol": "3",
      "color": "#ffcb7b"
    },
    "inference": {
      "name": "추론",
      "symbol": "✦",
      "color": "#97ded4"
    },
    "thinking": {
      "name": "사고력",
      "symbol": "◆",
      "color": "#c5b4ff"
    },
    "english": {
      "name": "영어",
      "symbol": "ABC",
      "color": "#a9d6f7"
    }
  },
  "games": [
    {
      "id": "blocks",
      "area": "hangul",
      "name": "글자 블록 대전",
      "description": "자음과 모음을 합쳐 자동차를 로봇으로 변신시켜요.",
      "skill": "글자 만들기",
      "art": "<span class=\"big-symbol\">ㄱㅏ</span><i>✦</i>",
      "engine": "battle",
      "reward": "robot",
      "stylesheet": "theme.css",
      "interaction": "ordered-choice"
    },
    {
      "id": "word-pieces",
      "area": "hangul",
      "name": "낱말 조각 대전",
      "description": "두 글자로 낱말을 완성하며 이야기책을 채워요.",
      "skill": "낱말 순서",
      "art": "<span class=\"big-symbol\">가나</span><i>✧</i>",
      "engine": "battle",
      "reward": "book",
      "interaction": "ordered-choice"
    },
    {
      "id": "more-less",
      "area": "numbers",
      "name": "별 무리 대전",
      "description": "더 많고 적은 별을 찾으며 열기구로 하늘 섬에 가요.",
      "skill": "수량 비교",
      "art": "<span class=\"big-symbol\">★★</span><i>✦</i>",
      "engine": "battle",
      "reward": "balloon",
      "interaction": "count-choice"
    },
    {
      "id": "star-combine",
      "area": "numbers",
      "name": "별 합체 대전",
      "description": "두 별 무리의 수를 더해 우주선을 합체해요.",
      "skill": "수 합치기",
      "art": "<span class=\"big-symbol\">★＋</span><i>✦</i>",
      "engine": "battle",
      "reward": "spaceship",
      "stylesheet": "theme.css",
      "interaction": "count-choice"
    },
    {
      "id": "shadows",
      "area": "inference",
      "name": "그림자 대전",
      "description": "같은 그림자를 찾아 동물 극장을 열어요.",
      "skill": "윤곽 추론",
      "art": "<span class=\"big-symbol\">☂</span><i>✦</i>",
      "engine": "battle",
      "reward": "theater",
      "interaction": "memory-pairs"
    },
    {
      "id": "story-order",
      "area": "inference",
      "name": "이야기 순서 대전",
      "description": "다음 장면을 맞혀 짧은 영화를 완성해요.",
      "skill": "원인과 결과",
      "art": "<span class=\"big-symbol\">🎈</span><i>✧</i>",
      "engine": "battle",
      "reward": "animation",
      "interaction": "ordered-choice",
      "stylesheet": "theme.css"
    },
    {
      "id": "tools",
      "stylesheet": "theme.css",
      "area": "thinking",
      "name": "척척 도구 대전",
      "description": "알맞은 도구를 골라 회전목마를 고쳐요.",
      "skill": "도구의 쓰임",
      "art": "<span class=\"big-symbol\">🔦</span><i>✦</i>",
      "engine": "battle",
      "reward": "repair",
      "interaction": "grid-navigation"
    },
    {
      "id": "picture-pieces",
      "area": "thinking",
      "name": "그림 조각 대전",
      "description": "그림 조각을 맞혀 커다란 풍경을 완성해요.",
      "skill": "부분과 전체",
      "art": "<span class=\"big-symbol\">🧩</span><i>✧</i>",
      "engine": "battle",
      "reward": "puzzle",
      "stylesheet": "theme.css",
      "interaction": "ordered-choice"
    },
    {
      "id": "battle",
      "area": "hangul",
      "name": "숲속 별빛 대전",
      "description": "같은 글자와 첫 글자를 찾아 숲에 불빛을 밝혀요.",
      "skill": "글자 익히기",
      "art": "<span class=\"wand\">★</span><i>✧</i><b>✦</b>",
      "engine": "hangul-battle",
      "stylesheet": "theme.css",
      "reward": "forest",
      "interaction": "choice"
    },
    {
      "id": "pairs",
      "area": "hangul",
      "name": "한글 짝꿍 카드",
      "description": "글자와 그림의 짝을 찾아 동물 친구들을 만나게 해요.",
      "skill": "짝 기억하기",
      "art": "<span class=\"card-one\">가</span><span class=\"card-two\">★</span>",
      "engine": "hangul-pairs",
      "reward": "friends",
      "interaction": "memory-pairs"
    },
    {
      "id": "count",
      "area": "numbers",
      "name": "반짝별 세기",
      "description": "별을 세어 로켓 발사를 준비해요.",
      "skill": "수 세기",
      "art": "<span class=\"big-symbol\">🌟</span><i>✦</i><b>✧</b>",
      "engine": "lesson",
      "reward": "rocket",
      "interaction": "count-choice"
    },
    {
      "id": "train",
      "area": "numbers",
      "name": "칙칙폭폭 숫자 기차",
      "description": "비어 있는 기차 칸에 숫자를 태워요.",
      "skill": "수의 순서",
      "art": "<span class=\"big-symbol\">🚂</span><i>✦</i>",
      "engine": "battle",
      "reward": "train",
      "interaction": "count-choice",
      "stylesheet": "theme.css"
    },
    {
      "id": "pattern",
      "area": "inference",
      "name": "알록달록 꽃길",
      "description": "다음 무늬를 찾아 나비가 오는 꽃길을 만들어요.",
      "skill": "규칙 찾기",
      "art": "<span class=\"big-symbol\">🌷</span><i>✽</i>",
      "engine": "battle",
      "reward": "garden",
      "interaction": "grid-navigation",
      "stylesheet": "theme.css"
    },
    {
      "id": "detective",
      "area": "inference",
      "name": "꼬마 동물 탐정",
      "description": "단서로 찾은 동물들을 지도에 모아 기념사진을 찍어요.",
      "skill": "단서 듣기",
      "art": "<span class=\"big-symbol\">🔎</span><i>✦</i>",
      "engine": "lesson",
      "reward": "safari",
      "interaction": "choice"
    },
    {
      "id": "basket",
      "area": "thinking",
      "name": "쏙쏙 바구니",
      "description": "같은 무리의 물건을 찾으며 친구들과 소풍을 준비해요.",
      "skill": "분류하기",
      "art": "<span class=\"big-symbol\">🧺</span><i>✧</i>",
      "engine": "lesson",
      "reward": "picnic",
      "interaction": "choice"
    },
    {
      "id": "trail",
      "area": "thinking",
      "name": "친구와 집으로 길찾기",
      "description": "발판을 따라 친구와 함께 집으로 돌아와요.",
      "skill": "공간 탐색",
      "art": "<span class=\"big-symbol\">🧭</span><i>✦</i>",
      "engine": "lesson",
      "reward": "rescue",
      "interaction": "grid-navigation"
    },
    {
      "id": "alphabet-dino",
      "area": "english",
      "name": "알파벳 공룡",
      "description": "같은 알파벳을 찾아 공룡 알을 부화시켜요.",
      "skill": "알파벳 글자 이름",
      "art": "<span class=\"big-symbol\">🦕</span><i>✦</i>",
      "engine": "battle",
      "reward": "dino-hatch",
      "interaction": "memory-pairs",
      "stylesheet": "theme.css"
    },
    {
      "id": "animal-listen",
      "area": "english",
      "name": "영어 동물 친구",
      "description": "영어를 듣고 동물원 친구들을 찾아요.",
      "skill": "동물 이름 듣기",
      "art": "<span class=\"big-symbol\">🐶</span><i>✦</i>",
      "engine": "battle",
      "reward": "zoo",
      "stylesheet": "theme.css",
      "interaction": "memory-pairs"
    },
    {
      "id": "rainbow-colors",
      "area": "english",
      "name": "무지개 색깔",
      "description": "영어 색깔 이름을 듣고 무지개를 만들어요.",
      "skill": "색 이름 듣기",
      "art": "<span class=\"big-symbol\">🌈</span><i>✦</i>",
      "engine": "battle",
      "reward": "rainbow",
      "interaction": "choice"
    },
    {
      "id": "word-flight",
      "area": "english",
      "name": "영어 단어 여행",
      "description": "그림과 영어 단어를 연결해 비행기로 여행해요.",
      "skill": "생활 단어 연결",
      "art": "<span class=\"big-symbol\">✈️</span><i>✦</i>",
      "engine": "battle",
      "reward": "airplane",
      "interaction": "choice"
    }
  ]
};
