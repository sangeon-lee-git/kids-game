'use strict';
const activity = {
  storyDetail: q => ({ label: q.label, icon: { nabi:'🦋',sagwa:'🍎',podo:'🍇',hama:'🦛',tokki:'🐰',moja:'🧢' }[q.id] }),
  deck: () => Park.shuffled([
    ['nabi', '나비', 'butterfly', '토'], ['sagwa', '사과', 'apple', '나'],
    ['podo', '포도', 'grape', '사'], ['hama', '하마', 'hippo', '도'],
    ['tokki', '토끼', 'rabbit', '비'], ['moja', '모자', 'cap', '하'],
  ].map(([id, label, art, extra]) => ({ id, label, art, extra, learningText: label, answer: [...label],
    prompt: label + ', 두 글자를 순서대로 놓아 봐!', voice: 'word-' + id }))),
  show(q, { board, el, choices, picture, feedback, win }) {
    board.append(picture(BattleArt.icon(q.art), q.label));
    const slots = el('div', 'word-slots');
    const cells = q.answer.map((_, i) => {
      const cell = el('span', 'word-slot empty', '?');
      cell.setAttribute('aria-label', (i + 1) + '번째 빈칸');
      slots.append(cell);
      return cell;
    });
    board.append(slots);
    let position = 0;
    let remaining = [...q.answer, q.extra];
    function drawChoices() {
      choices(remaining.map(letter => ({ key: letter, label: letter })), q.answer[position], option => {
        cells[position].textContent = option.key;
        cells[position].className = 'word-slot filled';
        cells[position].setAttribute('aria-label', (position + 1) + '번째 글자 ' + option.key);
        position++;
        remaining = remaining.filter(letter => letter !== option.key);
        if (position === 2) win();
        else {
          feedback.textContent = '좋아! 두 번째 글자도 놓아 봐.';
          drawChoices();
        }
      });
    }
    drawChoices();
  },
};
