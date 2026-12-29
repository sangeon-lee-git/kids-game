'use strict';
(async () => {
  const at = id => document.getElementById(id);
  const storageKey = 'kids-park.voice-review.v1';
  const f1 = new URLSearchParams(location.search).get('voice') === 'f1';
  let lines = SoheeLines;
  const speakers = f1 ? { f1: 'F1' } : { sohee: '소희', vivian: 'Vivian' };
  const groups = { tools: '척척 도구 대전', battle: '대전', park: '공통 학습', hangul: '한글', story: '이야기 보상', english: '영어 학습' };
  const states = { pending: '미점검', ok: '확인 완료', fix: '수정 필요' };
  let records = {}, metadata, active;
  const rows = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (!saved || Array.isArray(saved) || typeof saved !== 'object') throw new Error();
    records = saved;
  } catch { at('saveStatus').textContent = '기존 기록을 읽을 수 없습니다. 이 화면의 기록은 내보내기로 보관해 주세요.'; }
  try {
    const response = await fetch(f1 ? 'config/f1-learning.json' : 'config/voice-recordings.json');
    if (!response.ok) throw new Error();
    metadata = await response.json();
    if (f1) lines = Object.fromEntries(Object.entries(metadata).map(([id, item]) => [id.slice(3), item.text]));
    for (const key of Object.keys(lines)) for (const speaker of Object.keys(speakers)) {
      if (!metadata[speaker + '/' + key]?.audio_sha256) throw new Error();
    }
  } catch {
    at('summary').textContent = '녹음 목록을 불러오지 못했습니다. 인터넷에 연결한 뒤 새로고침해 주세요.';
    return;
  }
  function status(id, text) {
    const record = records[id];
    if (!record || !Object.hasOwn(states, record.status)) return 'pending';
    return record.text !== text || record.audio_sha256 !== metadata[id].audio_sha256 ? 'stale' : record.status;
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
      at('saveStatus').textContent = '점검 기록을 이 브라우저에 저장했습니다.';
    } catch { at('saveStatus').textContent = '브라우저에 저장하지 못했습니다. 창을 닫기 전에 기록을 내보내 주세요.'; }
  }
  function stop() {
    if (active) {
      active.audio.pause();
      active.audio.removeAttribute('src');
      active.audio.load();
      active.button.setAttribute('aria-pressed', 'false');
      active = undefined;
    }
    at('stop').disabled = true;
    at('playStatus').textContent = '';
  }
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function filter() {
    const query = at('search').value.trim().toLowerCase();
    let shown = 0, complete = 0, fix = 0, stale = 0;
    for (const row of rows) {
      const values = Object.keys(speakers).map(s => status(s + '/' + row.key, row.text));
      complete += values.filter(s => s === 'ok').length;
      fix += values.filter(s => s === 'fix').length;
      stale += values.filter(s => s === 'stale').length;
      row.node.hidden = !((!at('group').value || row.key.startsWith(at('group').value + '/')) &&
        (!query || (row.key + ' ' + row.text).toLowerCase().includes(query)) &&
        (!at('filter').value || values.includes(at('filter').value)));
      if (!row.node.hidden) shown++;
    }
    at('summary').textContent = `대본 ${rows.length}개 중 ${shown}개 표시 · 녹음 ${rows.length * Object.keys(speakers).length}개 · 확인 완료 ${complete} · 수정 필요 ${fix} · 재점검 필요 ${stale}`;
  }
  for (const [key, text] of Object.entries(lines)) {
    const card = element('article', '', 'clip');
    card.dataset.key = key;
    card.append(element('div', `${groups[key.split('/')[0]] || key.split('/')[0]} · ${key}`, 'key'), element('h2', text));
    const voices = element('div', '', 'voices');
    for (const [speaker, name] of Object.entries(speakers)) {
      const id = speaker + '/' + key;
      const box = element('div', '', 'voice');
      box.dataset.speaker = speaker;
      const title = element('h3', name);
      const button = element('button', '▶ ' + name + ' 재생');
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', name + ': ' + text + ' 재생');
      const error = element('p', '', 'error');
      error.setAttribute('role', 'status');
      button.onclick = async () => {
        if (active?.button === button) { stop(); return; }
        stop();
        error.textContent = '';
        const audio = new Audio(`shared/voice/${id}.ogg`);
        const playing = { audio, button };
        active = playing;
        button.setAttribute('aria-pressed', 'true');
        at('stop').disabled = false;
        at('playStatus').textContent = name + ' 재생 중 · ' + text;
        const failed = () => {
          if (active !== playing) return;
          stop();
          error.textContent = '재생하지 못했습니다. 연결 또는 기기의 소리 설정을 확인하고 다시 눌러 주세요.';
        };
        audio.onended = () => { if (active === playing) stop(); };
        audio.onerror = failed;
        try { await audio.play(); } catch { failed(); }
      };
      const stale = element('p', '대본 또는 녹음이 변경됐습니다. 이전 메모를 참고해 다시 확인해 주세요.', 'stale');
      const label = element('label', name + ' 점검 상태');
      const select = element('select');
      select.setAttribute('aria-label', name + ' 점검 상태: ' + key);
      for (const [value, title] of Object.entries(states)) {
        const option = element('option', title); option.value = value; select.append(option);
      }
      const staleOption = element('option', '재점검 필요'); staleOption.value = 'stale'; staleOption.disabled = true; select.append(staleOption);
      label.append(select);
      const memoLabel = element('label', name + ' 메모');
      const memo = element('textarea');
      memo.maxLength = 4000;
      memo.placeholder = '예: 첫 글자 발음이 불명확함';
      memo.value = typeof records[id]?.memo === 'string' ? records[id].memo : '';
      memoLabel.append(memo);
      const refresh = () => {
        const value = status(id, text);
        box.dataset.status = value;
        stale.hidden = value !== 'stale';
        select.value = value;
      };
      select.onchange = () => {
        records[id] = { text, audio_sha256: metadata[id].audio_sha256, status: select.value, memo: memo.value, updated_at: new Date().toISOString() };
        save(); refresh(); filter();
      };
      memo.oninput = () => {
        // A note edit must not mark changed audio as reviewed.
        records[id] = { text, audio_sha256: metadata[id].audio_sha256, status: 'pending', ...records[id], memo: memo.value, updated_at: new Date().toISOString() };
        save();
      };
      refresh();
      box.append(title, button, error, stale, label, memoLabel);
      voices.append(box);
    }
    card.append(voices); at('list').append(card); rows.push({ key, text, node: card });
  }
  at('search').oninput = filter;
  at('group').onchange = filter;
  at('filter').onchange = filter;
  at('stop').onclick = stop;
  window.addEventListener('pagehide', stop);
  at('export').disabled = false;
  at('export').onclick = () => {
    const entries = [];
    for (const [key, text] of Object.entries(lines)) for (const speaker of Object.keys(speakers)) {
      const id = speaker + '/' + key;
      entries.push({ key, speaker, text, audio_sha256: metadata[id].audio_sha256, status: status(id, text), memo: records[id]?.memo || '', previous_review: records[id] || null });
    }
    const blob = new Blob([JSON.stringify({ schema: 1, exported_at: new Date().toISOString(), entries }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = element('a'); link.href = url; link.download = 'voice-review-' + new Date().toISOString().slice(0, 10) + '.json';
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  filter();
})();
