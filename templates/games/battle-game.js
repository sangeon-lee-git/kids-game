// Starter example: replace with the user-approved game before removing scaffold.
'use strict';
const activity = {
  deck: () => Park.shuffled([
    ['ga', '가', 'ㄱ', 'ㅏ', '가방', 'bag'], ['na', '나', 'ㄴ', 'ㅏ', '나비', 'butterfly'],
    ['mo', '모', 'ㅁ', 'ㅗ', '모자', 'cap'], ['gu', '구', 'ㄱ', 'ㅜ', '구두', 'shoes'],
    ['to', '토', 'ㅌ', 'ㅗ', '토끼', 'rabbit'], ['bu', '부', 'ㅂ', 'ㅜ', '부엉이', 'owl'],
  ].map(([id, label, consonant, answer, word, art]) => ({ id, label, consonant, answer, word, art,
    prompt: word + '의 첫 글자 ‘' + label + '’를 만들자!', voice: 'blocks-' + id }))),
  show(q, { board, el, choices, picture, win }) {
    board.append(picture(BattleArt.icon(q.art), q.word));
    const row = el('div', 'assembly');
    const consonantNames = { 'ㄱ': '기역', 'ㄴ': '니은', 'ㅁ': '미음', 'ㅌ': '티읕', 'ㅂ': '비읍' };
    const vowelNames = { 'ㅏ': '아', 'ㅗ': '오', 'ㅜ': '우' };
    const consonant = el('span', 'letter-block', q.consonant);
    consonant.append(el('small', 'block-name', consonantNames[q.consonant]));
    const missing = el('span', 'letter-block empty', '?');
    row.append(consonant, el('span', 'operator', '+'), missing,
      el('span', 'operator', '→'), el('span', 'letter-goal', q.label));
    board.append(row);
    choices(['ㅏ', 'ㅗ', 'ㅜ'].map(v => ({ key: v, label: v, caption: vowelNames[v] })), q.answer, () => {
      missing.textContent = q.answer;
      missing.append(el('small', 'block-name', vowelNames[q.answer]));
      missing.className = 'letter-block filled';
      win();
    });
  },
};
