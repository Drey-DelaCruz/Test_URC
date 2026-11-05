const preview = document.getElementById('site-preview');
const frameWrap = document.getElementById('preview-frame-wrap');
const saveLabel = document.getElementById('save-label');
const stateDot = document.querySelector('.state-dot');
const toast = document.querySelector('.admin-toast');
const inspectorEmpty = document.getElementById('empty-inspector');
const inspector = document.getElementById('text-inspector');
const contentField = document.getElementById('content-field');
const elementType = document.getElementById('element-type');
const publishDialog = document.getElementById('publish-dialog');
let selectedKey = null;
let saveTimer;

const send = message => preview.contentWindow?.postMessage(message, '*');
preview.addEventListener('load', () => send({ type: 'cms:getState' }));
const notify = message => {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toast.classList.remove('show'), 2200);
};
const saving = () => {
  if (saveLabel) saveLabel.textContent = 'Saving draft…';
  stateDot?.classList.add('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (saveLabel) saveLabel.textContent = 'All changes saved locally';
    stateDot?.classList.remove('saving');
  }, 650);
};

window.addEventListener('message', event => {
  const message = event.data || {};
  if (message.type === 'cms:state') document.getElementById('editable-count').textContent = `${message.textCount} text fields`;
  if (message.type === 'cms:selected') {
    selectedKey = message.key;
    contentField.value = message.value.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
    elementType.textContent = message.label;
    inspectorEmpty.hidden = true;
    inspector.hidden = false;
  }
  if (message.type === 'cms:changed') saving();
  if (message.type === 'cms:imageChanged') { saving(); notify(`${message.key === 'hero' ? 'Hero' : 'About'} image replaced`); }
  if (message.type === 'cms:published') publishDialog.showModal();
  if (message.type === 'cms:exportData') exportContent(message.content);
});

contentField.addEventListener('input', () => {
  if (!selectedKey) return;
  send({ type: 'cms:applyText', key: selectedKey, value: contentField.value.replace(/\n/g, '<br>') });
  saving();
});

document.querySelectorAll('.page-nav button').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.page-nav button').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  send({ type: 'cms:scroll', target: button.dataset.scroll });
}));

document.querySelectorAll('[data-device]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('[data-device]').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  frameWrap.className = `preview-frame ${button.dataset.device}`;
}));

const useImage = (key, file) => {
  if (!file?.type.startsWith('image/')) return notify('Please choose an image file');
  if (file.size > 5 * 1024 * 1024) return notify('Please use an image smaller than 5 MB');
  const reader = new FileReader();
  reader.onload = () => send({ type: 'cms:applyImage', key, value: reader.result });
  reader.readAsDataURL(file);
};

document.querySelectorAll('.image-drop').forEach(drop => {
  const input = drop.querySelector('input');
  input.addEventListener('change', () => useImage(drop.dataset.imageKey, input.files[0]));
  drop.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('dragging'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
  drop.addEventListener('drop', event => {
    event.preventDefault();
    drop.classList.remove('dragging');
    useImage(drop.dataset.imageKey, event.dataTransfer.files[0]);
  });
});

document.getElementById('publish-button').addEventListener('click', () => send({ type: 'cms:publish' }));
document.getElementById('export-button').addEventListener('click', () => send({ type: 'cms:export' }));
document.getElementById('undo-button').addEventListener('click', () => { preview.contentWindow.location.reload(); notify('Preview reloaded'); });
document.getElementById('reset-button').addEventListener('click', () => {
  if (confirm('Reset every text and image change made in this browser?')) send({ type: 'cms:reset' });
});
publishDialog.querySelector('button').addEventListener('click', () => publishDialog.close());

function exportContent(content) {
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), content }, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'urc-website-content.json';
  link.click();
  URL.revokeObjectURL(link.href);
  notify('Content file exported');
}

// Admin workspace navigation
document.querySelectorAll('[data-admin-view]').forEach(button => button.addEventListener('click', () => {
  const view = button.dataset.adminView;
  document.querySelectorAll('[data-admin-view]').forEach(item => item.classList.toggle('active', item === button));
  document.querySelectorAll('[data-admin-panel]').forEach(panel => {
    const active = panel.dataset.adminPanel === view;
    panel.hidden = !active;
    panel.classList.toggle('active', active);
  });
}));
const requestedAdminView = new URLSearchParams(location.search).get('view');
if (requestedAdminView) document.querySelector(`[data-admin-view="${requestedAdminView}"]`)?.click();

// Submission analytics and approval workflow
const SUBMISSIONS_KEY = 'urcAdminSubmissions';
const submissionNames = ['Ana Reyes','Miguel Santos','Patricia Lim','Carlo Mendoza','Bianca Cruz','Rafael Garcia','Sofia Navarro','Luis Ramos','Angela Tan','Marco Villanueva','Nina Flores','Paolo Aquino'];
const submissionCategories = ['Research Assistance','Publication Award','Conference Subsidy','Ethics Review'];
const submissionDepartments = ['Institute of Arts and Sciences','Institute of Technology','Graduate Studies','Institute of Education','Institute of Health Sciences','Business Administration'];
const seedSubmissions = () => submissionNames.map((name,index) => ({
  id:`URC-2026-${String(1082-index).padStart(4,'0')}`,
  applicant:name,
  email:`${name.toLowerCase().replace(/\s+/g,'.')}@feu.edu.ph`,
  department:submissionDepartments[index % submissionDepartments.length],
  category:submissionCategories[index % submissionCategories.length],
  title:[
    'Community-centered research initiative',
    'Scholarly publication recognition',
    'International conference presentation',
    'Research ethics protocol review'
  ][index % 4],
  submittedAt:new Date(Date.now() - index * 6.5e7).toISOString(),
  status:index < 6 ? 'Pending' : index < 10 ? 'Approved' : 'Rejected'
}));
const getSubmissions = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(SUBMISSIONS_KEY) || 'null');
    if (Array.isArray(stored)) return stored;
  } catch {}
  const seeded = seedSubmissions();
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(seeded));
  return seeded;
};
const saveSubmissions = submissions => localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(submissions));
const safeText = value => String(value ?? '').replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
const formatSubmissionDate = value => new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric'}).format(new Date(value));

function renderAdminDashboard() {
  const submissions = getSubmissions();
  const statusCount = status => submissions.filter(item => item.status === status).length;
  const pending = statusCount('Pending'), approved = statusCount('Approved'), rejected = statusCount('Rejected');
  const today = new Date().toDateString();
  document.getElementById('metric-total').textContent = submissions.length;
  document.getElementById('metric-pending').textContent = pending;
  document.getElementById('metric-approved').textContent = approved;
  document.getElementById('metric-today').textContent = submissions.filter(item => new Date(item.submittedAt).toDateString() === today).length;
  document.getElementById('approval-count').textContent = pending;
  document.getElementById('dashboard-date').textContent = new Intl.DateTimeFormat('en-PH',{weekday:'long',month:'long',day:'numeric'}).format(new Date());

  const categoryCounts = submissionCategories.map(category => submissions.filter(item => item.category === category).length);
  const max = Math.max(...categoryCounts,1);
  document.getElementById('bar-chart').innerHTML = categoryCounts.map((count,index) => `<div class="bar-item"><strong>${count}</strong><div class="bar" style="height:${Math.max(6,(count/max)*100)}%"></div><span>${safeText(submissionCategories[index])}</span></div>`).join('');

  const total = Math.max(submissions.length,1), pendingEnd = pending/total*100, approvedEnd = pendingEnd + approved/total*100;
  document.getElementById('status-donut').style.background = `conic-gradient(#e7b635 0 ${pendingEnd}%, #16865a ${pendingEnd}% ${approvedEnd}%, #d76458 ${approvedEnd}% 100%)`;
  document.getElementById('donut-total').textContent = submissions.length;
  document.getElementById('status-legend').innerHTML = [['Pending','#e7b635',pending],['Approved','#16865a',approved],['Rejected','#d76458',rejected]].map(([label,color,count]) => `<div class="legend-item"><i style="background:${color}"></i><span>${label}</span><b>${count}</b></div>`).join('');
  document.getElementById('recent-list').innerHTML = submissions.slice(0,4).map(item => `<div class="recent-item"><span><b>${safeText(item.id)}</b><em class="status-pill ${safeText(item.status)}">${safeText(item.status)}</em></span><strong>${safeText(item.category)}</strong><small>${safeText(item.applicant)} · ${formatSubmissionDate(item.submittedAt)}</small></div>`).join('');
  renderOverviewChoiceCharts();
}

function renderOverviewChoiceCharts() {
  const source = document.getElementById('insights-form-select')?.value || 'conference';
  const api = source === 'publication' ? window.URCPublicationForm : window.URCConferenceForm;
  const root = document.getElementById('overview-choice-charts');
  if (!api || !root) return;
  const responses = api.readSubmissions();
  const questions = api.questions.filter(question => question.type === 'choice');
  const colors = ['#08734a','#e7b635','#4386b2','#d76458','#7654a8','#2ca9a1','#d8873f','#78933c','#b14f7c','#637381','#20a46b','#aa7c18'];
  document.getElementById('statistics-question-count').textContent = questions.length;
  document.getElementById('statistics-response-count').textContent = responses.length;
  document.getElementById('statistics-source-title').textContent = `${source === 'publication' ? 'Publication Award' : 'Conference Subsidy'} statistics`;
  root.innerHTML = questions.map(question => {
    const distribution = answerDistribution(question, responses);
    const answered = distribution.reduce((sum,[,count]) => sum + count, 0);
    const segments = distribution.filter(([,count]) => count > 0).map(([label,count],index) => `<i title="${safeText(label)}: ${count}" style="width:${answered ? count / answered * 100 : 0}%;background:${colors[index % colors.length]}"></i>`).join('');
    const legend = distribution.map(([label,count],index) => `<div><i style="background:${colors[index % colors.length]}"></i><span title="${safeText(label)}">${safeText(label)}</span><strong>${count}</strong></div>`).join('');
    return `<article class="choice-overview-card ${distribution.length > 12 ? 'many-options' : ''}"><header><div><span>QUESTION ${question.number}</span><h3>${safeText(question.label)}</h3></div><strong>${answered} answered</strong></header><div class="stacked-choice-bar" role="img" aria-label="Response distribution for ${safeText(question.label)}">${segments || '<em>No responses yet</em>'}</div><div class="stacked-choice-legend">${legend}</div></article>`;
  }).join('');
}

function renderApprovals() {
  const submissions = getSubmissions();
  const filter = document.getElementById('approval-filter').value;
  const visible = filter === 'All' ? submissions : submissions.filter(item => item.status === filter);
  const body = document.getElementById('approval-table-body');
  body.innerHTML = visible.map(item => `<tr><td><strong>${safeText(item.title)}</strong><small>${safeText(item.id)}</small></td><td><strong>${safeText(item.applicant)}</strong><small>${safeText(item.email)}</small></td><td><strong>${safeText(item.category)}</strong><small>${safeText(item.department)}</small></td><td>${formatSubmissionDate(item.submittedAt)}</td><td><span class="status-pill ${safeText(item.status)}">${safeText(item.status)}</span></td><td>${item.status === 'Pending' ? `<div class="decision-actions"><button class="decision-button approve" type="button" data-decision="Approved" data-submission-id="${safeText(item.id)}">Approve</button><button class="decision-button reject" type="button" data-decision="Rejected" data-submission-id="${safeText(item.id)}">Reject</button></div>` : `<span class="decision-complete">Decision recorded</span>`}</td></tr>`).join('');
  document.getElementById('approval-empty').hidden = visible.length > 0;
  document.querySelector('.approval-table-wrap').hidden = visible.length === 0;
}

document.getElementById('approval-filter')?.addEventListener('change', renderApprovals);
document.getElementById('approval-table-body')?.addEventListener('click', event => {
  const button = event.target.closest('[data-decision]');
  if (!button) return;
  const submissions = getSubmissions();
  const item = submissions.find(entry => entry.id === button.dataset.submissionId);
  if (!item) return;
  item.status = button.dataset.decision;
  item.decidedAt = new Date().toISOString();
  saveSubmissions(submissions);
  renderAdminDashboard();
  renderApprovals();
  renderFormResponses();
  notify(`${item.id} marked ${item.status.toLowerCase()}`);
});
document.querySelector('[data-open-approvals]')?.addEventListener('click', () => document.querySelector('[data-admin-view="approvals"]')?.click());
document.querySelectorAll('[data-open-form-responses]').forEach(button => button.addEventListener('click', () => {
  document.querySelector('[data-admin-view="forms"]')?.click();
  const source = document.getElementById('insights-form-select')?.value || 'conference';
  document.querySelector(`[data-form-workspace-button="${source}"]`)?.click();
}));
document.getElementById('insights-form-select')?.addEventListener('change', renderOverviewChoiceCharts);
document.getElementById('statistics-toggle')?.addEventListener('click', event => {
  const button = event.currentTarget;
  const panel = document.getElementById('choice-statistics-panel');
  const expanded = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(expanded));
  button.querySelector('span').textContent = expanded ? 'Hide statistics' : 'Show statistics';
  button.querySelector('b').textContent = expanded ? '−' : '＋';
  panel.hidden = !expanded;
  if (expanded) renderOverviewChoiceCharts();
});
document.querySelectorAll('[data-admin-view]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.adminView === 'overview') renderAdminDashboard();
  if (button.dataset.adminView === 'approvals') renderApprovals();
  if (button.dataset.adminView === 'forms') renderFormResponses();
}));
renderAdminDashboard();
renderApprovals();

// Conference subsidy form responses, answer analytics, and uploaded documents
const conferenceForm = window.URCConferenceForm;
const responseDialog = document.getElementById('response-dialog');
const questionSelect = document.getElementById('question-analytics-select');
const formatFileSize = bytes => {
  if (!Number(bytes)) return '0 B';
  const units = ['B','KB','MB','GB'];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / (1024 ** unit)).toFixed(unit ? 1 : 0)} ${units[unit]}`;
};

function syncConferenceSubmissions(responses) {
  const submissions = getSubmissions();
  let changed = false;
  responses.forEach(response => {
    if (submissions.some(item => item.id === response.id)) return;
    submissions.unshift({
      id:response.id,
      applicant:response.applicant,
      email:response.email,
      department:response.answers?.department === 'Others' ? response.answers?.departmentOther || 'Others' : response.answers?.department || 'Not provided',
      category:'Conference Subsidy',
      title:response.answers?.workTitle || 'Conference subsidy application',
      submittedAt:response.submittedAt,
      status:'Pending'
    });
    changed = true;
  });
  if (changed) saveSubmissions(submissions);
}

function answerDistribution(question, responses) {
  if (question.type === 'choice') return question.options.map(option => [option, responses.filter(response => {
    const answer = response.answers?.[question.id];
    return answer === option || (option === 'Others' && answer === 'Other');
  }).length]);
  const answers = new Map();
  responses.forEach(response => {
    const answer = String(response.answers?.[question.id] || '').trim() || 'No answer provided';
    answers.set(answer, (answers.get(answer) || 0) + 1);
  });
  return [...answers.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function renderQuestionChart() {
  if (!conferenceForm || !questionSelect) return;
  const questionnaire = conferenceForm.questions.filter(item => item.type !== 'file');
  const question = questionnaire.find(item => item.id === questionSelect.value) || questionnaire[0];
  if (!question) return;
  const responses = conferenceForm.readSubmissions();
  const distribution = answerDistribution(question, responses);
  const max = Math.max(...distribution.map(([,count]) => count), 1);
  document.getElementById('question-chart-title').textContent = `${question.number}. ${question.label}`;
  document.getElementById('question-chart-note').textContent = `${responses.length} total response${responses.length === 1 ? '' : 's'} · ${question.type === 'choice' ? 'selected answers' : 'submitted written answers'}`;
  document.getElementById('question-chart').innerHTML = distribution.length
    ? distribution.map(([label,count]) => `<div class="answer-bar-row ${question.type === 'choice' ? '' : 'written-answer'}"><span title="${safeText(label)}">${safeText(label)}</span><div><i style="width:${(count / max) * 100}%"></i></div><strong>${count}</strong></div>`).join('')
    : '<p class="answer-chart-empty">No responses have been submitted for this question.</p>';
}

function renderFormResponses() {
  if (!conferenceForm) return;
  const responses = conferenceForm.readSubmissions();
  const queue = getSubmissions();
  const body = document.getElementById('form-response-body');
  document.getElementById('form-response-count').textContent = responses.length + (window.URCPublicationForm?.readSubmissions().length || 0);
  if (body) body.innerHTML = responses.map(response => {
    const status = queue.find(item => item.id === response.id)?.status || 'Pending';
    const fileCount = Object.keys(response.files || {}).length;
    const department = response.answers?.department === 'Others' ? response.answers?.departmentOther || 'Others' : response.answers?.department || '—';
    return `<tr><td><strong>${safeText(response.applicant)}</strong><small>${safeText(response.email)}</small></td><td><strong>${safeText(response.answers?.conferenceName || 'Not provided')}</strong><small>${safeText(response.answers?.conferenceType || '—')} · ${safeText(department)}</small></td><td>${formatSubmissionDate(response.submittedAt)}</td><td><span class="file-count">${fileCount} file${fileCount === 1 ? '' : 's'}</span></td><td><span class="status-pill ${safeText(status)}">${safeText(status)}</span></td><td><button class="view-response-button" type="button" data-view-response="${safeText(response.id)}">View all answers <b>→</b></button></td></tr>`;
  }).join('');
  const empty = document.getElementById('form-response-empty');
  const table = document.querySelector('.form-response-table-wrap');
  if (empty) empty.hidden = responses.length > 0;
  if (table) table.hidden = responses.length === 0;
  renderQuestionChart();
}

function openFormResponse(submissionId) {
  const response = conferenceForm?.readSubmissions().find(item => item.id === submissionId);
  if (!response || !responseDialog) return;
  document.getElementById('response-title').textContent = response.applicant;
  document.getElementById('response-meta').textContent = `${response.id} · ${response.email} · Submitted ${formatSubmissionDate(response.submittedAt)}`;
  let currentSection = '';
  document.getElementById('response-answer-list').innerHTML = conferenceForm.questions.filter(question => question.type !== 'file').map(question => {
    const section = question.section !== currentSection ? `<h4>${safeText(question.section)}</h4>` : '';
    currentSection = question.section;
    const rawAnswer = response.answers?.[question.id];
    const customAnswer = question.other && (rawAnswer === 'Others' || rawAnswer === 'Other') ? response.answers?.[question.other.id] : '';
    const answer = customAnswer ? `${rawAnswer} — ${customAnswer}` : rawAnswer || 'No answer provided';
    return `${section}<article><span>Question ${question.number}</span><h5>${safeText(question.label)}</h5><p>${safeText(answer)}</p></article>`;
  }).join('');
  const fileQuestions = conferenceForm.questions.filter(question => question.type === 'file');
  document.getElementById('response-file-list').innerHTML = fileQuestions.map(question => {
    const file = response.files?.[question.id];
    return file ? `<article class="response-file-card"><span>DOC</span><div><strong>${safeText(file.name)}</strong><small>${safeText(question.label)} · ${formatFileSize(file.size)}</small></div><button type="button" data-download-file="${safeText(file.id)}">Download</button></article>` : `<article class="response-file-card missing"><span>—</span><div><strong>No file submitted</strong><small>${safeText(question.label)}</small></div></article>`;
  }).join('');
  responseDialog.showModal();
}

questionSelect?.addEventListener('change', renderQuestionChart);
document.getElementById('form-response-body')?.addEventListener('click', event => {
  const button = event.target.closest('[data-view-response]');
  if (button) openFormResponse(button.dataset.viewResponse);
});
responseDialog?.querySelectorAll('[data-close-response]').forEach(button => button.addEventListener('click', () => responseDialog.close()));
responseDialog?.addEventListener('click', async event => {
  const button = event.target.closest('[data-download-file]');
  if (!button) return;
  button.disabled = true;
  button.textContent = 'Preparing…';
  try {
    const file = await conferenceForm.getFile(button.dataset.downloadFile);
    if (!file) throw new Error('File not found');
    const url = URL.createObjectURL(file.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`${file.name} downloaded`);
  } catch {
    notify('This uploaded file is no longer available in this browser');
  } finally {
    button.disabled = false;
    button.textContent = 'Download';
  }
});

async function initializeConferenceResponses() {
  if (!conferenceForm) return;
  try {
    const responses = await conferenceForm.ensureDemoSubmissions();
    syncConferenceSubmissions(responses);
    if (questionSelect && !questionSelect.options.length) {
      const questionnaire = conferenceForm.questions.filter(question => question.type !== 'file');
      const sections = [...new Set(questionnaire.map(question => question.section))];
      questionSelect.innerHTML = sections.map(section => `<optgroup label="${safeText(section)}">${questionnaire.filter(question => question.section === section).map(question => `<option value="${safeText(question.id)}">${question.number}. ${safeText(question.label)}</option>`).join('')}</optgroup>`).join('');
    }
    renderAdminDashboard();
    renderApprovals();
    renderFormResponses();
  } catch (error) {
    console.error(error);
    notify('Form responses could not be loaded');
  }
}
initializeConferenceResponses();

// Portal content manager
const contentType = document.getElementById('content-type');
const recordsRoot = document.getElementById('manager-records');
const managerForm = document.getElementById('manager-form');
const recordId = document.getElementById('record-id');
const recordTitle = document.getElementById('record-title');
const recordMetaOne = document.getElementById('record-meta-one');
const recordMetaTwo = document.getElementById('record-meta-two');
const recordDate = document.getElementById('record-date');
const recordUrl = document.getElementById('record-url');
const recordBody = document.getElementById('record-body');
let portalContent = window.URCData?.getContent();

const contentSchema = {
  opportunities: { title:'title', metaOne:'type', metaTwo:'audience', date:'deadline', url:'url', body:'description', labels:['Title','Type','Audience','Deadline','Application link','Description'] },
  announcements: { title:'title', metaOne:'category', metaTwo:null, date:'date', url:'url', body:'body', labels:['Headline','Category','Optional label','Date','Destination link','Announcement'] },
  publications: { title:'title', metaOne:'authors', metaTwo:'department', date:'year', url:null, body:'abstract', labels:['Publication title','Authors','Department','Year','Optional link','Abstract'] },
  people: { title:'name', metaOne:'role', metaTwo:'area', date:null, url:'email', body:null, labels:['Full name','Role','Area of responsibility','Optional note','Email address','Optional biography'] }
};

const currentCollection = () => portalContent?.[contentType.value] || [];
const selectedRecord = () => currentCollection().find(item => item.id === recordId.value);
const valueFor = (item, key) => key ? item?.[key] ?? '' : '';

function renderRecordList(selectFirst = false) {
  const schema = contentSchema[contentType.value];
  const collection = currentCollection();
  recordsRoot.innerHTML = collection.map(item => `<button class="manager-record ${item.id === recordId.value ? 'active' : ''}" type="button" data-record-id="${item.id}"><strong>${String(item[schema.title] || 'Untitled').replace(/[&<>"']/g, '')}</strong><small>${String(item[schema.metaOne] || item[schema.date] || 'Portal record').replace(/[&<>"']/g, '')}</small></button>`).join('');
  recordsRoot.querySelectorAll('[data-record-id]').forEach(button => button.addEventListener('click', () => loadRecord(button.dataset.recordId)));
  if (selectFirst && collection[0]) loadRecord(collection[0].id);
}

function updateManagerLabels() {
  const labels = contentSchema[contentType.value].labels;
  document.getElementById('title-label').childNodes[0].textContent = `${labels[0]} `;
  document.getElementById('meta-one-label').textContent = labels[1];
  document.getElementById('meta-two-label').textContent = labels[2];
  document.getElementById('date-label').childNodes[0].textContent = `${labels[3]} `;
  document.getElementById('url-label').childNodes[0].textContent = `${labels[4]} `;
  document.getElementById('body-label').childNodes[0].textContent = `${labels[5]} `;
}

function loadRecord(id) {
  const schema = contentSchema[contentType.value];
  const item = currentCollection().find(record => record.id === id);
  if (!item) return;
  recordId.value = item.id;
  recordTitle.value = valueFor(item, schema.title);
  recordMetaOne.value = valueFor(item, schema.metaOne);
  recordMetaTwo.value = valueFor(item, schema.metaTwo);
  recordDate.value = valueFor(item, schema.date);
  recordUrl.value = valueFor(item, schema.url);
  recordBody.value = valueFor(item, schema.body);
  document.getElementById('manager-form-title').textContent = valueFor(item, schema.title) || 'Untitled record';
  renderRecordList();
}

function createRecord() {
  const type = contentType.value;
  const id = `${type.slice(0,3)}-${Date.now()}`;
  const defaults = type === 'opportunities' ? {id,title:'New opportunity',type:'Grant',audience:'Everyone',field:'All disciplines',deadline:new Date().toISOString().slice(0,10),status:'Open',featured:false,description:'',url:'#'} : type === 'announcements' ? {id,title:'New announcement',date:new Date().toISOString().slice(0,10),category:'Update',body:'',url:'index.html'} : type === 'publications' ? {id,title:'New repository record',authors:'',department:'',year:new Date().getFullYear(),topic:'General',type:'Research output',abstract:''} : {id,name:'New team member',role:'',area:'',email:'urc@feu.edu.ph',initials:'URC'};
  portalContent[type].unshift(defaults);
  window.URCData.saveContent(portalContent);
  loadRecord(id);
  notify('New portal record created');
}

contentType?.addEventListener('change', () => { recordId.value = ''; updateManagerLabels(); renderRecordList(true); });
document.getElementById('new-content-button')?.addEventListener('click', createRecord);
document.getElementById('delete-content-button')?.addEventListener('click', () => {
  if (!recordId.value || !confirm('Delete this portal record?')) return;
  portalContent[contentType.value] = currentCollection().filter(item => item.id !== recordId.value);
  window.URCData.saveContent(portalContent);
  recordId.value = '';
  renderRecordList(true);
  notify('Portal record deleted');
});
managerForm?.addEventListener('submit', event => {
  event.preventDefault();
  const item = selectedRecord();
  const schema = contentSchema[contentType.value];
  if (!item) return;
  item[schema.title] = recordTitle.value.trim();
  if (schema.metaOne) item[schema.metaOne] = recordMetaOne.value.trim();
  if (schema.metaTwo) item[schema.metaTwo] = recordMetaTwo.value.trim();
  if (schema.date) item[schema.date] = schema.date === 'year' ? Number(recordDate.value) || new Date().getFullYear() : recordDate.value.trim();
  if (schema.url) item[schema.url] = recordUrl.value.trim();
  if (schema.body) item[schema.body] = recordBody.value.trim();
  if (contentType.value === 'people') item.initials = item.name.split(/\s+/).map(part => part[0]).slice(0,2).join('').toUpperCase();
  window.URCData.saveContent(portalContent);
  document.getElementById('manager-form-title').textContent = item[schema.title];
  renderRecordList();
  notify('Portal record saved');
});

if (portalContent && contentType) { updateManagerLabels(); renderRecordList(true); }

