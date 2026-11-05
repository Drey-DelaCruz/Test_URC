(() => {
  if (!window.URC_FEATURES?.physicalRouting) return;

  const ROUTING_KEY = 'urcPhysicalRoutingV1';
  const stages = [
    'Online application submitted',
    'Awaiting hardcopy submission to department',
    'Under department review',
    'Returned to applicant by department',
    'Endorsed to institute reviewer',
    'Under institute reviewer review',
    'Returned to applicant by institute reviewer',
    'Endorsed to institute dean',
    'Endorsed to URC',
    'Physical packet received by URC',
    'Completed'
  ];
  const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
  const readRouting = () => {
    try { const rows = JSON.parse(localStorage.getItem(ROUTING_KEY) || '[]'); return Array.isArray(rows) ? rows : []; }
    catch { return []; }
  };
  const writeRouting = rows => localStorage.setItem(ROUTING_KEY, JSON.stringify(rows));

  function registerSubmission(submission) {
    const rows = readRouting();
    if (rows.some(row => row.id === submission.id)) return;
    rows.unshift({
      id:submission.id,
      applicant:submission.applicant,
      email:submission.email,
      submittedAt:submission.submittedAt,
      stage:'Awaiting hardcopy submission to department',
      updatedAt:new Date().toISOString(),
      history:[{ stage:'Online application submitted', at:submission.submittedAt }]
    });
    writeRouting(rows);
  }

  function enhanceSubmissionConfirmation() {
    const dialog = document.getElementById('success-dialog');
    if (!dialog) return;
    const actions = dialog.querySelector(':scope > div:last-child');
    const flow = document.createElement('section');
    flow.className = 'physical-next-steps';
    flow.innerHTML = `
      <div class="pilot-label">PILOT · PHYSICAL ROUTING</div>
      <h3>Complete your printed submission</h3>
      <ol>
        <li><b>Print the application packet</b><span>Keep the reference number visible on every document.</span></li>
        <li><b>Attach the required documents</b><span>Use the checklist included in the print packet.</span></li>
        <li><b>Submit the hard copy to your department</b><span>The department will begin the physical approval route.</span></li>
      </ol>
      <p><b>Email notice:</b> automatic email delivery needs the production server. For this local prototype, print or save the prepared copy now.</p>
      <a class="print-packet-link" id="print-submission-packet" href="#" target="_blank">Print or save application packet <span>↗</span></a>`;
    dialog.insertBefore(flow, actions);

    document.addEventListener('urc:submission-saved', event => {
      const submission = event.detail?.submission;
      if (!submission) return;
      registerSubmission(submission);
      document.getElementById('print-submission-packet').href = `print-application.html?id=${encodeURIComponent(submission.id)}`;
    });
  }

  function addAdminRoutingWorkspace() {
    const tabs = document.querySelector('.admin-tabs');
    const formsTab = tabs?.querySelector('[data-admin-view="forms"]');
    const approvalsPanel = document.querySelector('[data-admin-panel="approvals"]');
    if (!tabs || !formsTab || !approvalsPanel) return;

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.dataset.adminView = 'physical-routing';
    tab.innerHTML = 'Physical routing <span id="physical-routing-count">0</span>';
    formsTab.after(tab);

    const panel = document.createElement('section');
    panel.className = 'admin-view physical-routing-view';
    panel.dataset.adminPanel = 'physical-routing';
    panel.hidden = true;
    panel.innerHTML = `
      <div class="routing-shell">
        <header class="routing-heading">
          <div><span>PHYSICAL DOCUMENT WORKFLOW</span><h1>Application routing</h1><p>Manually record the latest known location of each printed application packet.</p></div>
          <b>Pilot feature</b>
        </header>
        <aside class="routing-note"><strong>Director-only workspace</strong><p>The department, institute reviewer, and dean continue using physical papers. Update a stage only when URC receives a confirmation or the actual packet.</p></aside>
        <div class="routing-table-wrap">
          <table class="routing-table"><thead><tr><th>Application</th><th>Current physical stage</th><th>Last updated</th><th>Packet</th></tr></thead><tbody id="routing-table-body"></tbody></table>
        </div>
        <div class="routing-empty" id="routing-empty" hidden><span>□</span><h2>No applications yet</h2><p>New conference subsidy submissions will appear here.</p></div>
        <p class="routing-message" id="routing-message" role="status" aria-live="polite"></p>
      </div>`;
    approvalsPanel.after(panel);

    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-admin-view]').forEach(item => item.classList.toggle('active', item === tab));
      document.querySelectorAll('[data-admin-panel]').forEach(item => {
        const active = item === panel;
        item.hidden = !active;
        item.classList.toggle('active', active);
      });
      renderRoutingTable();
    });

    panel.addEventListener('change', event => {
      const select = event.target.closest('[data-routing-stage]');
      if (!select) return;
      const rows = readRouting();
      const record = rows.find(row => row.id === select.dataset.routingStage);
      if (!record) return;
      record.stage = select.value;
      record.updatedAt = new Date().toISOString();
      record.history ||= [];
      record.history.push({ stage:record.stage, at:record.updatedAt });
      writeRouting(rows);
      renderRoutingTable();
      const message = document.getElementById('routing-message');
      message.textContent = `${record.id} updated to “${record.stage}”.`;
      clearTimeout(message.timer);
      message.timer = setTimeout(() => { message.textContent = ''; }, 3500);
    });

    async function initializeRouting() {
      const api = window.URCConferenceForm;
      if (!api) return renderRoutingTable();
      let responses = api.readSubmissions();
      if (!responses.length && api.ensureDemoSubmissions) responses = await api.ensureDemoSubmissions();
      responses.forEach(registerSubmission);
      renderRoutingTable();
    }
    initializeRouting().catch(console.error);
  }

  function renderRoutingTable() {
    const body = document.getElementById('routing-table-body');
    if (!body) return;
    const api = window.URCConferenceForm;
    const responses = api?.readSubmissions() || [];
    responses.forEach(registerSubmission);
    const routing = readRouting();
    const rows = responses.map(response => ({ response, route:routing.find(item => item.id === response.id) })).filter(item => item.route);
    document.getElementById('physical-routing-count').textContent = rows.length;
    body.innerHTML = rows.map(({response,route}) => {
      const department = response.answers?.department === 'Others' ? response.answers?.departmentOther : response.answers?.department;
      const updated = new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(route.updatedAt));
      const options = stages.map(stage => `<option ${stage === route.stage ? 'selected' : ''}>${escapeHtml(stage)}</option>`).join('');
      return `<tr><td><strong>${escapeHtml(response.applicant)}</strong><small>${escapeHtml(response.id)} · ${escapeHtml(department || 'Department not provided')}</small></td><td><select data-routing-stage="${escapeHtml(response.id)}" aria-label="Physical routing stage for ${escapeHtml(response.applicant)}">${options}</select></td><td>${escapeHtml(updated)}</td><td><a href="print-application.html?id=${encodeURIComponent(response.id)}" target="_blank">Print packet ↗</a></td></tr>`;
    }).join('');
    document.querySelector('.routing-table-wrap').hidden = rows.length === 0;
    document.getElementById('routing-empty').hidden = rows.length > 0;
  }

  enhanceSubmissionConfirmation();
  addAdminRoutingWorkspace();
})();
