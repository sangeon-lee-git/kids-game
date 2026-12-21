'use strict';
const EnglishActivity = (() => {
  const ranges = ['ABCDE', 'FGHIJ', 'KLMNO', 'PQRST', 'UVWXYZ'];
  const readRange = () => ranges.includes(Park.read('english.letters')) ? Park.read('english.letters') : ranges[0];
  const levels = ['easy', 'standard', 'challenge'];
  const readLevel = () => levels.includes(Park.read('english.letters.level')) ? Park.read('english.letters.level') : 'easy';
  const count = () => Park.read('english.choices') === '2' ? 2 : 3;
  const line = q => [q.voice, q.word, 'english'];
  const makeQuestion = (word, icon, meaning, mode, key = word.toLowerCase()) => ({
    id: key, answer: key, word, icon, meaning, label: word, voice: key, voiceGroup: 'english', voiceText: word,
    prompt: { letters: '같은 글자를 찾아 줘!', animals: '영어를 듣고 동물을 찾아 줘!', colors: '영어를 듣고 색깔을 골라 줘!', words: '그림과 같은 영어 단어는?' }[mode],
  });
  function create(mode, source = []) {
    const pool = () => mode === 'letters' ? [...readRange()].map(word => makeQuestion(word, word, word, mode, 'letter-' + word.toLowerCase())) : source.map(([word, icon, meaning]) => makeQuestion(word, icon, meaning, mode));
    const listening = mode === 'animals' || mode === 'colors';
    const showPrompt = (q, board, reveal = false) => {
      const target = board.querySelector('.english-target');
      if (!target) return;
      target.replaceChildren();
      if (listening && !reveal && Park.rememberedSound()) {
        const speaker = document.createElement('span'); speaker.textContent = '🔊'; speaker.setAttribute('aria-label', '영어 듣기 문제'); target.append(speaker); return;
      }
      if (mode === 'colors') { const swatch = document.createElement('span'); swatch.className = 'english-swatch'; swatch.style.backgroundColor = q.icon; target.append(swatch); }
      else { const picture = document.createElement('span'); picture.textContent = q.icon; target.append(picture); }
      if ((listening && (reveal || !Park.rememberedSound())) || (mode === 'words' && reveal)) {
        const text = document.createElement('small'); text.textContent = `${q.word} · ${q.meaning}`; target.append(text);
      }
    };
    return {
      deck: () => Park.shuffled(pool()),
      letterDifficulty: mode === 'letters' ? readLevel : undefined,
      storyDetail: q => ({label:q.word,icon:q.icon}),
      show(q, {board, el, choices}) {
        const target = el('div', 'english-target'); board.append(target); showPrompt(q, board);
        const options = [q, ...Park.shuffled(pool().filter(item => item.id !== q.id)).slice(0, count() - 1)].map(item => {
          if (mode === 'colors') return { key:item.id,label:item.meaning,art:`<span class="english-swatch" style="background-color:${item.icon}"></span>`,hideLabel:Park.rememberedSound() };
          if (mode === 'animals') return { key:item.id,label:item.meaning,art:`<span class="english-animal">${item.icon}</span>`,hideLabel:true };
          return { key:item.id,label:item.word, ...(mode === 'words' ? {listen:line(item)} : {}) };
        });
        choices(options, q.answer);
      },
      refreshPrompt: (q, board) => showPrompt(q, board),
      revealHint: (q, board) => { if (listening) showPrompt(q, board, true); },
      reveal: (q, board) => showPrompt(q, board, true),
      review(q, el) {
        const button = el('button', 'learned-item english-review'); button.type='button';
        if (mode === 'colors') { const swatch=el('span','english-swatch'); swatch.style.backgroundColor=q.icon; button.append(swatch); }
        else if (mode !== 'letters') button.append(el('span','english-review-icon',q.icon));
        const pair=mode==='letters'&&readLevel()==='challenge'?q.word+' · '+q.word.toLowerCase():q.word;
        button.append(el('span','',pair+' 🔊'));
        button.setAttribute('aria-label', pair+' 영어 글자 이름 다시 듣기'); button.onclick=()=>Park.narrate([line(q)]);
        return button;
      },
      addSettings(dialog) {
        const label=document.createElement('label'); label.textContent='보기 수';
        const select=document.createElement('select'); select.id='englishChoiceCount'; select.innerHTML='<option value="2">2개</option><option value="3">3개</option>'; label.append(select); dialog.querySelector('#apply').before(label);
        if (mode === 'letters') { const range=document.createElement('label'); range.textContent='알파벳 범위'; const fields=document.createElement('select'); fields.id='englishLetterRange'; ranges.forEach(value=>fields.add(new Option(value[0]+' – '+value.at(-1),value))); range.append(fields); dialog.querySelector('#apply').before(range); }
        if (mode === 'letters') { const difficulty=document.createElement('label'); difficulty.textContent='난이도'; const select=document.createElement('select'); select.id='englishLetterLevel'; select.innerHTML='<option value="easy">쉬움 · 먼저 보고 찾기</option><option value="standard">보통 · 대문자 짝</option><option value="challenge">도전 · 대소문자 짝</option>'; difficulty.append(select); dialog.querySelector('#apply').before(difficulty); }
        dialog.querySelector('#voiceSelect option[value="device"]').textContent='기기 한국어·영어 음성';
      },
      openSettings(dialog) {
        dialog.querySelector('#englishChoiceCount').value=String(count());
        if (mode==='letters') dialog.querySelector('#englishLetterRange').value=readRange();
        if (mode==='letters') dialog.querySelector('#englishLetterLevel').value=readLevel();
      },
      applySettings(dialog) {
        Park.write('english.choices',dialog.querySelector('#englishChoiceCount').value);
        if (mode==='letters') { Park.write('english.letters',dialog.querySelector('#englishLetterRange').value); Park.write('english.letters.level',dialog.querySelector('#englishLetterLevel').value); }
      },
    };
  }
  return {create};
})();
