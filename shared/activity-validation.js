'use strict';
const ActivityValidation = (() => {
  function requireValue(condition, message) {
    if (!condition) throw new Error('문제 데이터 오류: ' + message);
  }
  function voice(key, group = 'park') {
    requireValue(typeof SoheeLines[group + '/' + key] === 'string', '없는 음성 ' + group + '/' + key);
  }
  function deck(questions, battle = false) {
    requireValue(Array.isArray(questions) && questions.length >= 5, '한 판에 필요한 문제가 5개 이상이어야 합니다.');
    if (!battle) return;
    const ids = new Set();
    for (const question of questions) {
      requireValue(question && typeof question.id === 'string' && question.id.length > 0, '문제 ID 누락');
      requireValue(!ids.has(question.id), '중복 문제 ID ' + question.id);
      ids.add(question.id);
      for (const field of ['prompt', 'label', 'voice']) requireValue(typeof question[field] === 'string' && question[field].trim(), question.id + ': ' + field + ' 누락');
      requireValue(question.answer !== undefined && question.answer !== null, question.id + ': 정답 누락');
      voice(question.voice, question.voiceGroup || 'battle');
    }
  }
  function choices(options, answer) {
    requireValue(Array.isArray(options) && options.length >= 2, '보기가 2개 이상이어야 합니다.');
    const keys = options.map(option => String(option.key));
    requireValue(new Set(keys).size === keys.length, '중복 보기');
    requireValue(options.every(option => option.key !== undefined && option.label !== undefined && String(option.label).trim()), '보기 이름 또는 키 누락');
    requireValue(keys.includes(String(answer)), '정답이 보기에 없습니다.');
  }
  return { deck, choices, voice };
})();
