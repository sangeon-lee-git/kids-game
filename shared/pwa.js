'use strict';
(() => {
  const root = new URL('../', document.currentScript.src);
  const at = id => document.getElementById(id);
  let registration, installEvent, refreshing = false;
  const status = (message, state) => {
    if (!at('offlineStatus')) return;
    at('offlineStatus').textContent = message;
    at('offlineStatus').dataset.state = state;
  };
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    if (at('installApp') && !installed()) at('installApp').hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installEvent = undefined;
    if (at('installApp')) at('installApp').hidden = true;
    if (at('installHelp')) at('installHelp').hidden = true;
  });
  if (at('installApp')) at('installApp').onclick = async () => {
    if (!installEvent) return;
    const prompt = installEvent;
    installEvent = undefined;
    at('installApp').hidden = true;
    await prompt.prompt();
    await prompt.userChoice;
  };
  if (installed() && at('installHelp')) at('installHelp').hidden = true;
  if (!('serviceWorker' in navigator) || !window.isSecureContext || location.protocol === 'file:') {
    status('앱 설치와 오프라인 준비는 HTTPS 주소에서 할 수 있어요.', 'unsupported');
    return;
  }
  const ready = () => {
    status('오프라인 준비 완료 · ' + Park.games.length + '개 놀이를 어디서든!', 'ready');
    if (at('retryOffline')) at('retryOffline').hidden = true;
  };
  const failure = () => {
    status('오프라인 저장을 마치지 못했어요. 인터넷 연결과 저장 공간을 확인해 주세요.', 'failed');
    if (at('retryOffline')) at('retryOffline').hidden = false;
  };
  const waiting = () => {
    if (at('refreshApp')) at('refreshApp').hidden = false;
  };
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type === 'PARK_OFFLINE_READY') ready();
    if (event.data?.type === 'PARK_OFFLINE_FAILED' && at('offlineStatus')?.dataset.state !== 'ready') failure();
    if (event.data?.type === 'PARK_UPDATE_BUSY') {
      refreshing = false;
      status('새 버전을 시작하려면 다른 놀이공원 창을 닫고 다시 눌러 주세요.', 'update');
    }
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) location.reload();
    else ready();
  });
  if (at('refreshApp')) at('refreshApp').onclick = () => {
    if (registration?.waiting) {
      refreshing = true;
      registration.waiting.postMessage({ type: 'PARK_ACTIVATE' });
    }
  };
  if (at('retryOffline')) at('retryOffline').onclick = async () => {
    status('오프라인 놀이를 다시 준비하고 있어요…', 'preparing');
    if (!registration?.active) { register(); return; }
    registration.active.postMessage({ type: 'PARK_REPAIR' });
    try { await registration.update(); } catch { failure(); }
  };
  async function check(worker) {
    const channel = new MessageChannel();
    const timeout = setTimeout(() => { channel.port1.close(); failure(); }, 5000);
    channel.port1.onmessage = event => {
      clearTimeout(timeout);
      channel.port1.close();
      if (event.data.ready) ready();
      else failure();
    };
    worker.postMessage({ type: 'PARK_STATUS' }, [channel.port2]);
  }
  function register() {
    return navigator.serviceWorker.register(new URL('sw.js', root), { scope: root.pathname, updateViaCache: 'none' }).then(reg => {
    registration = reg;
    if (reg.active) check(reg.active);
    if (reg.waiting) waiting();
    const watch = worker => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed') {
          if (navigator.serviceWorker.controller) waiting();
          else ready();
        }
        if (worker.state === 'redundant' && !reg.active) failure();
      });
    };
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    }).catch(failure);
  }
  register();
})();
