'use strict';
// Each 2x2 puzzle uses four adjacent quadrants of the same painted square.
const pictures = ['car', 'rainbow', 'butterfly', 'flower', 'house'];
function tileArt(id, quadrant) {
  const slot = pictures.indexOf(id);
  const x = (slot % 3) * 2 + quadrant % 2;
  const y = Math.floor(slot / 3) * 2 + Math.floor(quadrant / 2);
  return '<span class="paint" aria-hidden="true" style="background-position:' +
    (x * 20) + '% ' + (y * 100 / 3) + '%"></span>';
}
const activity={
  deck:()=>Park.shuffled([['rainbow','무지개',3],['butterfly','나비',0],['flower','꽃',2],['car','자동차',1],['house','집',3]].map(([id,label,missing])=>({id,label,answer:[String(missing),String((missing+2)%4)],prompt:label+'의 두 조각을 찾아 줘!',voice:'puzzle'}))),
  show(q, {board, el, choices, win, feedback}) {
    const grid = el('div', 'puzzle-grid');
    grid.setAttribute('aria-label', q.label + ' 그림');
    const cells = Array.from({length:4}, (_, i) => {
      const cell = el('div', 'puzzle-cell');
      if (q.answer.includes(String(i))) {
        cell.classList.add('empty');
        cell.textContent = '?';
      } else cell.innerHTML = tileArt(q.id, i);
      grid.append(cell);
      return cell;
    });
    board.append(grid);
    function step(i) {
      const key = q.answer[i];
      const cell = cells[Number(key)];
      cell.classList.add('active-target');
      feedback.textContent = '테두리 안에 들어갈 조각을 찾아 줘!';
      const others = Park.shuffled(['0','1','2','3'].filter(n => n !== key && n !== q.answer[i-1])).slice(0,2);
      choices([key,...others].map(crop => ({
        key:crop, label:q.label + ' ' + ['왼쪽 위','오른쪽 위','왼쪽 아래','오른쪽 아래'][crop],
        hideLabel:true, art:tileArt(q.id, Number(crop))
      })), key, () => {
        cell.className = 'puzzle-cell word-slot filled';
        cell.innerHTML = tileArt(q.id, Number(key));
        if (!i) return step(1);
        grid.classList.add('complete');
        grid.setAttribute('aria-label','완성한 '+q.label+' 그림');
        win();
      });
    }
    step(0);
  },
};
