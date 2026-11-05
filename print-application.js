(() => {
  const api = window.URCConferenceForm;
  const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
  const reference = new URLSearchParams(location.search).get('id');
  const response = api?.readSubmissions().find(item => item.id === reference);
  const loading = document.getElementById('packet-loading');
  const error = document.getElementById('packet-error');
  const content = document.getElementById('packet-content');

  if (!window.URC_FEATURES?.physicalRouting || !response) {
    loading.hidden = true;
    error.hidden = false;
    return;
  }

  const answerFor = question => {
    const raw = response.answers?.[question.id];
    if (question.other && (raw === 'Others' || raw === 'Other')) {
      const custom = response.answers?.[question.other.id];
      return custom ? `${raw} — ${custom}` : raw;
    }
    return raw || 'No answer provided';
  };
  const formatDate = value => new Intl.DateTimeFormat('en-PH',{dateStyle:'long',timeStyle:'short'}).format(new Date(value));

  document.getElementById('packet-reference').textContent = response.id;
  document.getElementById('packet-footer-reference').textContent = response.id;
  const institute = answerFor(api.questions.find(question => question.id === 'institute'));
  const department = answerFor(api.questions.find(question => question.id === 'department'));
  document.getElementById('packet-summary').innerHTML = `
    <div><small>Applicant</small><strong>${escapeHtml(response.applicant)}</strong></div>
    <div><small>FEU email</small><strong>${escapeHtml(response.email)}</strong></div>
    <div><small>Institute / Department</small><strong>${escapeHtml(institute)} · ${escapeHtml(department)}</strong></div>
    <div><small>Submitted</small><strong>${escapeHtml(formatDate(response.submittedAt))}</strong></div>`;

  const questions = api.questions.filter(question => question.type !== 'file');
  const sections = [...new Set(questions.map(question => question.section))];
  document.getElementById('packet-answers').innerHTML = sections.map(section => `
    <section class="answer-section"><h3>${escapeHtml(section)}</h3><div>${questions.filter(question => question.section === section).map(question => `
      <article><span>Question ${question.number}</span><h4>${escapeHtml(question.label)}</h4><p>${escapeHtml(answerFor(question))}</p></article>`).join('')}</div></section>`).join('');

  const fileQuestions = api.questions.filter(question => question.type === 'file');
  document.getElementById('packet-upload-summary').innerHTML = fileQuestions.map(question => {
    const file = response.files?.[question.id];
    return `<article class="${file ? 'provided' : 'missing'}"><b>${file ? '✓' : '!'}</b><div><strong>${escapeHtml(question.label)}</strong><span>${file ? escapeHtml(file.name) : 'No softcopy uploaded'}</span></div></article>`;
  }).join('');

  loading.hidden = true;
  content.hidden = false;
  document.title = `${response.id} · Conference Subsidy Application Packet`;
  document.getElementById('print-packet').addEventListener('click', () => window.print());
})();
