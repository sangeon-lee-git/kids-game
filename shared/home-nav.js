'use strict';

// One picture and label for the lobby exit in every game and game overlay.
const ParkHome = (() => {
  const game = Park.games.find(item => item.id === document.body.dataset.game);
  function link(id = '') {
    return '<a class="park-home"' + (id ? ' id="' + id + '"' : '') +
      ' href="' + Park.homeUrl(game.area) + '" aria-label="놀이공원 첫 화면으로 돌아가기">' +
      '<img src="' + Park.url('shared/icons/home.svg') + '" width="32" height="32" alt="" draggable="false">' +
      '<span>첫 화면</span></a>';
  }
  function leave() {
    Park.stopAudio();
    window.dispatchEvent(new Event('park:leave'));
  }
  document.addEventListener('click', event => {
    if (event.target.closest('a.park-home') && !event.defaultPrevented &&
        event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) leave();
  });
  return { link, leave };
})();
