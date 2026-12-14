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
    }
  },
  "games": [
    {
      "id": "blocks",
      "area": "hangul",
      "name": "글자 블록 대전",
      "description": "자음과 모음을 합쳐 글자 마법을 쏴요.",
      "skill": "글자 만들기",
      "art": "<span class=\"big-symbol\">ㄱㅏ</span><i>✦</i>",
      "engine": "battle",
      "reward": "robot"
    },
    {
      "id": "word-pieces",
      "area": "hangul",
      "name": "낱말 조각 대전",
      "description": "두 글자를 순서대로 놓아 마법을 완성해요.",
      "skill": "낱말 순서",
      "art": "<span class=\"big-symbol\">가나</span><i>✧</i>",
      "engine": "battle"
    },
    {
      "id": "more-less",
      "area": "numbers",
      "name": "별 무리 대전",
      "description": "더 많고 적은 별 무리를 찾아 공격해요.",
      "skill": "수량 비교",
      "art": "<span class=\"big-symbol\">★★</span><i>✦</i>",
      "engine": "battle"
    },
    {
      "id": "star-combine",
      "area": "numbers",
      "name": "별 합체 대전",
      "description": "두 무리의 별을 합쳐 별빛 마법을 써요.",
      "skill": "수 합치기",
      "art": "<span class=\"big-symbol\">★＋</span><i>✦</i>",
      "engine": "battle"
    },
    {
      "id": "shadows",
      "area": "inference",
      "name": "그림자 대전",
      "description": "같은 그림자를 찾아 구름이와 대전해요.",
      "skill": "윤곽 추론",
      "art": "<span class=\"big-symbol\">☂</span><i>✦</i>",
      "engine": "battle"
    },
    {
      "id": "story-order",
      "area": "inference",
      "name": "이야기 순서 대전",
      "description": "다음 장면을 찾아 이야기 마법을 써요.",
      "skill": "원인과 결과",
      "art": "<span class=\"big-symbol\">🎈</span><i>✧</i>",
      "engine": "battle"
    },
    {
      "id": "tools",
      "area": "thinking",
      "name": "척척 도구 대전",
      "description": "알맞은 도구로 문제를 풀고 공격해요.",
      "skill": "도구의 쓰임",
      "art": "<span class=\"big-symbol\">🔦</span><i>✦</i>",
      "engine": "battle"
    },
    {
      "id": "picture-pieces",
      "area": "thinking",
      "name": "그림 조각 대전",
      "description": "빠진 그림을 완성해 필살기를 날려요.",
      "skill": "부분과 전체",
      "art": "<span class=\"big-symbol\">🧩</span><i>✧</i>",
      "engine": "battle",
      "reward": "puzzle"
    },
    {
      "id": "battle",
      "area": "hangul",
      "name": "숲속 별빛 대전",
      "description": "한글을 골라 별빛 마법을 쏴요.",
      "skill": "글자 익히기",
      "art": "<span class=\"wand\">★</span><i>✧</i><b>✦</b>",
      "engine": "hangul-battle"
    },
    {
      "id": "pairs",
      "area": "hangul",
      "name": "한글 짝꿍 카드",
      "description": "그림과 첫 글자가 같은 짝을 찾아요.",
      "skill": "짝 기억하기",
      "art": "<span class=\"card-one\">가</span><span class=\"card-two\">★</span>",
      "engine": "hangul-pairs"
    },
    {
      "id": "count",
      "area": "numbers",
      "name": "반짝별 세기",
      "description": "별을 하나씩 톡톡 눌러 세어요.",
      "skill": "수 세기",
      "art": "<span class=\"big-symbol\">🌟</span><i>✦</i><b>✧</b>",
      "engine": "lesson"
    },
    {
      "id": "train",
      "area": "numbers",
      "name": "칙칙폭폭 숫자 기차",
      "description": "비어 있는 기차 칸에 숫자를 태워요.",
      "skill": "수의 순서",
      "art": "<span class=\"big-symbol\">🚂</span><i>✦</i>",
      "engine": "lesson",
      "reward": "train"
    },
    {
      "id": "pattern",
      "area": "inference",
      "name": "알록달록 꽃길",
      "description": "반복되는 꽃길의 다음 모양을 찾아요.",
      "skill": "규칙 찾기",
      "art": "<span class=\"big-symbol\">🌷</span><i>✽</i>",
      "engine": "lesson"
    },
    {
      "id": "detective",
      "area": "inference",
      "name": "꼬마 동물 탐정",
      "description": "두 가지 단서를 듣고 동물을 찾아요.",
      "skill": "단서 듣기",
      "art": "<span class=\"big-symbol\">🔎</span><i>✦</i>",
      "engine": "lesson"
    },
    {
      "id": "basket",
      "area": "thinking",
      "name": "쏙쏙 바구니",
      "description": "함께 담을 물건을 골라요.",
      "skill": "분류하기",
      "art": "<span class=\"big-symbol\">🧺</span><i>✧</i>",
      "engine": "lesson"
    },
    {
      "id": "trail",
      "area": "thinking",
      "name": "친구와 집으로 길찾기",
      "description": "발판을 따라 친구와 함께 집으로 돌아와요.",
      "skill": "공간 탐색",
      "art": "<span class=\"big-symbol\">🧭</span><i>✦</i>",
      "engine": "lesson",
      "reward": "rescue"
    }
  ]
};
