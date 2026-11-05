(() => {
  if (!window.URC_FEATURES?.publicationAwardWorkflow) return;
  const api = window.URCPublicationForm;
  const reviewerPage = document.body.dataset.reviewerDashboard === 'true';
  const adminWorkspace = !reviewerPage && window.URC_FEATURES?.publicationAdminWorkspace !== false;
  const directorTools = adminWorkspace && window.URC_FEATURES?.publicationDirectorTools !== false;
  const tabs = document.querySelector('.admin-tabs');
  if (!api || !tabs) return;

  const STORAGE_KEY = 'urcPublicationWorkflowV1';
  const DAY = 86400000;
  const stageLabels = {
    chair_review:'Department Chair review',
    dean_review:'Dean endorsement',
    urc_review:'URC document check',
    reviewer_review:'Reviewer evaluation',
    returned:'Returned for correction',
    approved:'Approved',
    rejected:'Rejected'
  };
  const stageOwners = {
    chair_review:'Department Chair',dean_review:'Institute Dean',urc_review:'URC',reviewer_review:'Reviewers',returned:'Faculty applicant',approved:'Complete',rejected:'Complete'
  };
  const safe = value => String(value ?? '').replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
  const read = () => { try { const rows=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'); return Array.isArray(rows)?rows:[]; } catch { return []; } };
  const write = rows => localStorage.setItem(STORAGE_KEY,JSON.stringify(rows));
  const formatDate = value => new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(value));
  const dateOnly = value => new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric'}).format(new Date(value));
  const addDays = (value,days) => new Date(new Date(value).getTime()+days*DAY).toISOString();
  const currentRoleName = role => ({faculty:'Faculty applicant',chair:'Department Chair',dean:'Institute Dean',urc:'URC staff / Director',reviewer1:'Reviewer 1',reviewer2:'Reviewer 2',reviewer3:'Reviewer 3'}[role]||role);
  const allSubmissions = () => api.readAllSubmissions?.()||api.readSubmissions();
  const submissionFor = id => allSubmissions().find(item=>item.id===id);

  function makeRecord(submission,index) {
    const institute=api.instituteFor(submission.answers)||'Unassigned institute';
    const submittedAt=submission.submittedAt||new Date().toISOString();
    const base={
      id:submission.id,applicant:submission.applicant,email:submission.email,institute,
      department:submission.answers?.feuAuthorDepartment||'Department not provided',
      title:submission.answers?.fullCitation||'Publication Award application',submittedAt,
      stage:'chair_review',dueAt:addDays(submittedAt,3),returnedFrom:null,documentChecks:{},
      chair:{status:'Pending',note:'',at:null},dean:{status:'Pending',note:'',at:null},
      reviewers:[1,2,3].map(slot=>({slot,name:`Reviewer ${slot}`,vote:'Pending',note:'',at:null})),
      history:[{at:submittedAt,actor:submission.applicant||'Faculty applicant',action:'Application submitted',note:`Automatically routed to the ${institute} Department Chair.`}]
    };
    if(submission.demoStage){
      const chairAt=addDays(submittedAt,.2),deanAt=addDays(submittedAt,.5),urcAt=addDays(submittedAt,.8);base.dueAt=addDays(new Date(),(index%5)-2);
      if(['dean_review','urc_review','reviewer_review','returned','approved','rejected'].includes(submission.demoStage)){base.chair={status:'Endorsed',note:'Fictional sample endorsement.',at:chairAt};base.history.push({at:chairAt,actor:`${institute} Department Chair`,action:'Endorsed to Dean',note:'Fictional sample endorsement.'});}
      if(['urc_review','reviewer_review','approved','rejected'].includes(submission.demoStage)){base.dean={status:'Endorsed',note:'Fictional sample endorsement to URC.',at:deanAt};base.history.push({at:deanAt,actor:`${institute} Dean`,action:'Endorsed to URC',note:'Fictional sample endorsement.'});}
      if(['reviewer_review','approved','rejected'].includes(submission.demoStage)){base.history.push({at:urcAt,actor:'URC staff',action:'Assigned three reviewers',note:'Fictional reviewer assignment for demonstration.'});base.reviewers[0]={slot:1,name:'Dr. Sample Reviewer A',vote:submission.demoStage==='rejected'?'Reject':'Approve',note:'Fictional evaluation comment.',at:addDays(urcAt,.5)};}
      if(submission.demoStage==='approved'){base.reviewers[1]={slot:2,name:'Dr. Sample Reviewer B',vote:'Approve',note:'Fictional evaluation comment.',at:addDays(urcAt,.7)};base.history.push({at:base.reviewers[1].at,actor:'Automated majority check',action:'Application approved',note:'Fictional majority decision.'});}
      if(submission.demoStage==='rejected'){base.reviewers[1]={slot:2,name:'Dr. Sample Reviewer B',vote:'Reject',note:'Fictional evaluation comment.',at:addDays(urcAt,.7)};base.history.push({at:base.reviewers[1].at,actor:'Automated majority check',action:'Application rejected',note:'Fictional majority decision.'});}
      if(submission.demoStage==='returned'){base.returnedFrom='dean_review';base.history.push({at:addDays(submittedAt,.7),actor:`${institute} Dean`,action:'Returned for correction',note:'Fictional correction request for demonstration.'});}
      base.stage=submission.demoStage;
    }
    if(submission.id==='PUB-2026-410202'){
      const chairAt=addDays(submittedAt,.3),deanAt=addDays(submittedAt,.7),urcAt=addDays(submittedAt,1);
      base.stage='reviewer_review';base.dueAt=addDays(urcAt,5);
      base.chair={status:'Endorsed',note:'Application is complete.',at:chairAt};
      base.dean={status:'Endorsed',note:'Endorsed for URC evaluation.',at:deanAt};
      base.reviewers[0]={slot:1,name:'Reviewer 1',vote:'Approve',note:'Publication meets the award criteria.',at:addDays(urcAt,1)};
      base.reviewers[1]={slot:2,name:'Reviewer 2',vote:'Reject',note:'Additional verification is recommended.',at:addDays(urcAt,1.4)};
      base.history.push(
        {at:chairAt,actor:`${institute} Department Chair`,action:'Endorsed to Dean',note:'Application is complete.'},
        {at:deanAt,actor:`${institute} Dean`,action:'Endorsed to URC',note:'Endorsed for URC evaluation.'},
        {at:urcAt,actor:'URC staff',action:'Assigned three reviewers',note:'Independent reviewer evaluation started.'},
        {at:base.reviewers[0].at,actor:'Reviewer 1',action:'Voted Approve',note:base.reviewers[0].note},
        {at:base.reviewers[1].at,actor:'Reviewer 2',action:'Voted Reject',note:'Votes are split; Reviewer 3 is now required.'}
      );
    }
    return base;
  }

  function syncRecords() {
    const submissions=allSubmissions();
    const existing=read();
    const byId=new Map(existing.map(record=>[record.id,record]));
    const rows=submissions.map((submission,index)=>{const record=byId.get(submission.id)||makeRecord(submission,index);record.documentChecks=record.documentChecks||{};return record;});
    write(rows);return rows;
  }

  const tab=document.createElement('button');
  tab.type='button';tab.className='workflow-nav-button';tab.dataset.adminView='publication-workflow';tab.innerHTML='Award workflow <span>PILOT</span>';
  tabs.insertBefore(tab,tabs.querySelector('[data-admin-view="editor"]'));

  const panel=document.createElement('section');
  panel.className='admin-view workflow-view';panel.dataset.adminPanel='publication-workflow';panel.hidden=true;
  panel.innerHTML=`<div class="workflow-shell">
    <header class="workflow-heading"><div><span>PINNED WORKFLOW PILOT</span><h1>Publication Award processing</h1><p>Route each application from the Institute Chair and Dean to URC, then collect three independent reviewer decisions and calculate the majority result.</p><a class="reviewer-dashboard-link" href="reviewer-dashboard.html">Open reviewer dashboard →</a></div><aside class="workflow-pilot-card"><b>⌖</b><div><strong>Safe to test and remove</strong><small>Controlled by one setting in site-config.js.</small></div></aside></header>
    <div class="workflow-metrics">
      <article><span>Total applications</span><strong id="workflow-total">0</strong><small>Publication Award</small></article>
      <article><span>Awaiting endorsement</span><strong id="workflow-endorsement">0</strong><small>Chair or Dean</small></article>
      <article><span>With URC</span><strong id="workflow-urc">0</strong><small>Checking documents</small></article>
      <article><span>Under review</span><strong id="workflow-review">0</strong><small>Reviewer votes</small></article>
      <article><span>Final decisions</span><strong id="workflow-final">0</strong><small>Approved or rejected</small></article>
    </div>
    <div class="workflow-stage-strip" id="workflow-stage-strip"></div>
    <section class="workflow-attention" id="workflow-attention" hidden><header><div><span>DIRECTOR'S WORK QUEUE</span><h2>Needs attention</h2></div><button type="button" id="workflow-export-report">Export CSV report</button></header><div id="workflow-attention-cards"></div></section>
    <div class="workflow-toolbar"><div><label>Preview staff role<select id="workflow-role"><option value="urc">URC staff / Director</option><option value="chair">Department Chair</option><option value="dean">Institute Dean</option><option value="reviewer1">Reviewer 1</option><option value="reviewer2">Reviewer 2</option><option value="reviewer3">Reviewer 3</option><option value="faculty">Faculty applicant</option></select></label><label>Show applications<select id="workflow-filter"><option value="all">All visible applications</option><option value="action">Needs my action</option><option value="complete">Completed decisions</option><option value="returned">Returned for correction</option><option value="archive">Archive</option><option value="trash">Trash</option></select></label></div><p>Role switching is for prototype demonstration only.</p></div>
    <div class="workflow-advanced-filters" id="workflow-advanced-filters" hidden><label class="workflow-search">Search applications<input id="workflow-search" type="search" placeholder="Applicant, reference, title, or department"></label><label>Institute<select id="workflow-institute-filter"><option value="all">All institutes</option></select></label><label>Year<select id="workflow-year-filter"><option value="all">All years</option></select></label><label>Status<select id="workflow-status-filter"><option value="all">All statuses</option></select></label><label>Reviewer<select id="workflow-reviewer-filter"><option value="all">All reviewers</option></select></label><button type="button" id="workflow-clear-filters">Clear filters</button></div>
    <div class="workflow-table-wrap"><table class="workflow-table"><thead><tr><th>Application</th><th>Institute routing</th><th>Current stage</th><th>Assigned to</th><th>Reviewer votes</th><th>Due</th><th>Open</th></tr></thead><tbody id="workflow-body"></tbody></table></div>
    <div class="workflow-empty" id="workflow-empty" hidden><b>✓</b><h2>No applications in this view</h2><p>Change the role or filter to view another part of the workflow.</p></div>
  </div>`;
  document.body.insertBefore(panel,document.querySelector('.admin-toast'));

  const dialog=document.createElement('dialog');dialog.className='workflow-dialog';dialog.id='workflow-dialog';
  dialog.innerHTML=`<header class="workflow-dialog-head"><div><span>PUBLICATION AWARD WORKFLOW</span><h2 id="workflow-dialog-title"></h2><p id="workflow-dialog-meta"></p></div><button type="button" data-workflow-close aria-label="Close">×</button></header><div class="workflow-dialog-body"><section class="workflow-dialog-main"><div class="workflow-summary" id="workflow-summary"></div><div class="workflow-duplicate-warning" id="workflow-duplicate-warning" hidden></div><h3>Application answers</h3><div class="reviewer-answers" id="workflow-answers"></div><h3>Processing history</h3><div class="workflow-timeline" id="workflow-timeline"></div><h3>Independent reviewer decisions</h3><div class="workflow-reviewers" id="workflow-reviewers"></div></section><aside class="workflow-dialog-side"><h3>Document checklist</h3><div class="workflow-files" id="workflow-files"></div><section class="workflow-director-notes" id="workflow-director-notes-panel" hidden><h3>Private director notes</h3><div id="workflow-director-notes-list"></div><textarea id="workflow-director-note" rows="3" placeholder="Visible only in the director workspace."></textarea><label><input type="checkbox" id="workflow-note-in-packet"> Include private notes in the printed packet</label><button type="button" data-workflow-action="save-note">Save private note</button></section><section class="workflow-assign-panel" id="workflow-assign-panel" hidden><h3>Reviewer assignment</h3><label>Reviewer 1<input id="workflow-reviewer-1" value="Reviewer 1"></label><label>Reviewer 2<input id="workflow-reviewer-2" value="Reviewer 2"></label><label>Reviewer 3<input id="workflow-reviewer-3" value="Reviewer 3"></label><label>Review period<select id="workflow-review-days"><option value="3">3 days</option><option value="5" selected>5 days</option><option value="7">7 days</option><option value="10">10 days</option></select></label></section><section class="workflow-correction-panel" id="workflow-correction-panel" hidden><h3>Correction request</h3><p>Select everything the applicant must correct. Use Ctrl or Cmd to select multiple items.</p><select id="workflow-correction-items" multiple size="6"></select><textarea id="workflow-correction-note" rows="3" placeholder="Add a clear instruction for the applicant."></textarea></section><form id="reviewer-decision-form" class="reviewer-decision-form" hidden><h3>Your evaluation</h3><label for="reviewer-comment">Decision comment <span>*</span></label><textarea id="reviewer-comment" required rows="5" placeholder="Explain your decision after reviewing the application and documents."></textarea><p id="reviewer-comment-error" role="alert" hidden>Enter a comment before recording your decision.</p><small>Your decision is final once submitted.</small><div><button class="workflow-action-danger" type="submit" value="vote-reject">Reject</button><button class="workflow-action-primary" type="submit" value="vote-approve">Approve</button></div></form><p class="workflow-production-note">Pilot preview: reviewer identities can be switched for testing. Individual staff accounts will be connected in a later phase.</p></aside></div><footer class="workflow-actions"><div class="workflow-print-actions"><button class="workflow-action-secondary" type="button" data-workflow-routing>Print routing sheet</button><button class="workflow-action-secondary" type="button" data-workflow-print>Print application packet</button></div><div id="workflow-action-buttons"></div></footer>`;
  document.body.appendChild(dialog);
  if(window.URC_FEATURES?.publicationFullPrintPacket)dialog.querySelector('[data-workflow-print]').textContent='Print complete PDF packet';

  let activeId=null;
  const roleSelect=document.getElementById('workflow-role');
  const filterSelect=document.getElementById('workflow-filter');
  const searchInput=document.getElementById('workflow-search');
  const instituteFilter=document.getElementById('workflow-institute-filter');
  const yearFilter=document.getElementById('workflow-year-filter');
  const statusFilter=document.getElementById('workflow-status-filter');
  const reviewerFilter=document.getElementById('workflow-reviewer-filter');
  const reviewerFor=(record,role)=>/^reviewer[1-3]$/.test(role)?record.reviewers.find(item=>item.slot===Number(role.at(-1))):null;
  const concealVotes=(record,role)=>Boolean(reviewerFor(record,role)?.vote==='Pending');
  const visibleHistory=(record,role)=>concealVotes(record,role)?record.history.filter(item=>!/^Voted /.test(item.action)&&!['Reviewer 3 required','Application approved','Application rejected'].includes(item.action)):record.history;
  const displayedStage=(record,role)=>concealVotes(record,role)?'Assigned for your evaluation':stageLabels[record.stage];
  const roleNeedsAction=(record,role)=>({chair:'chair_review',dean:'dean_review',urc:'urc_review',faculty:'returned'}[role]===record.stage||(record.stage==='reviewer_review'&&/^reviewer[1-3]$/.test(role)&&record.reviewers[Number(role.at(-1))-1]?.vote==='Pending'));
  const roleCanSee=(record,role)=>!role.startsWith('reviewer')||Boolean(reviewerFor(record,role)&&['reviewer_review','approved','rejected'].includes(record.stage));
  const votesFor=record=>({approve:record.reviewers.filter(item=>item.vote==='Approve').length,reject:record.reviewers.filter(item=>item.vote==='Reject').length,pending:record.reviewers.filter(item=>item.vote==='Pending').length});
  const dueCopy=record=>{if(['approved','rejected'].includes(record.stage))return 'Complete';const days=Math.ceil((new Date(record.dueAt)-Date.now())/DAY);return days<0?`${Math.abs(days)} day${Math.abs(days)===1?'':'s'} overdue`:days===0?'Due today':`Due in ${days} day${days===1?'':'s'}`;};
  const dueSoon=record=>!['approved','rejected'].includes(record.stage)&&new Date(record.dueAt)>=Date.now()&&new Date(record.dueAt)-Date.now()<=3*DAY;
  const normalizedDoi=value=>String(value||'').toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'').trim();
  const normalizedTitle=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  function duplicateReasons(record,records){const submission=submissionFor(record.id),doi=normalizedDoi(submission?.answers?.doiLink),title=normalizedTitle(submission?.answers?.fullCitation);const matches=records.filter(item=>item.id!==record.id).flatMap(item=>{const other=submissionFor(item.id),reasons=[];if(doi&&doi===normalizedDoi(other?.answers?.doiLink))reasons.push(`same DOI as ${item.id}`);if(title&&title===normalizedTitle(other?.answers?.fullCitation))reasons.push(`same citation as ${item.id}`);return reasons;});return [...new Set(matches)];}
  const setOptions=(select,items,label)=>{const current=select.value;select.innerHTML=`<option value="all">${label}</option>`+items.map(item=>`<option value="${safe(item)}">${safe(item)}</option>`).join('');select.value=[...select.options].some(option=>option.value===current)?current:'all';};
  const isOverdue=record=>!['approved','rejected'].includes(record.stage)&&new Date(record.dueAt)<Date.now();
  const missingChecks=record=>{const submission=submissionFor(record.id);return api.questions.filter(question=>question.type==='file').filter(question=>{const raw=submission?.files?.[question.id],files=Array.isArray(raw)?raw:raw?[raw]:[];const state=record.documentChecks?.[question.id]||(files.length?'pending':question.required?'missing':'na');return state==='missing'||state==='replace';}).length;};
  function refreshFilterOptions(records){
    setOptions(instituteFilter,[...new Set(records.map(item=>item.institute))].sort(),'All institutes');
    setOptions(yearFilter,[...new Set(records.map(item=>String(new Date(item.submittedAt).getFullYear())))].sort().reverse(),'All years');
    setOptions(statusFilter,Object.keys(stageLabels).map(key=>stageLabels[key]),'All statuses');
    setOptions(reviewerFilter,[...new Set(records.flatMap(item=>item.reviewers.map(reviewer=>reviewer.name)).filter(Boolean))].sort(),'All reviewers');
  }
  function renderAttention(records){
    if(!adminWorkspace)return;
    const cards=[
      ['action','Ready for director',records.filter(item=>item.stage==='urc_review').length,'Document checks and reviewer assignment'],
      ['overdue','Overdue',records.filter(isOverdue).length,'Applications past their due date'],
      ['due-soon','Due soon',records.filter(dueSoon).length,'Deadlines within three days'],
      ['duplicates','Possible duplicates',records.filter(item=>duplicateReasons(item,records).length).length,'Matching DOI or complete citation'],
      ['documents','Document issues',records.filter(item=>missingChecks(item)>0).length,'Files marked missing or for replacement'],
      ['returned','Returned',records.filter(item=>item.stage==='returned').length,'Waiting for applicant corrections']
    ];
    document.getElementById('workflow-attention-cards').innerHTML=cards.map(([key,title,count,copy])=>`<button type="button" data-attention-filter="${key}"><span>${safe(title)}</span><strong>${count}</strong><small>${safe(copy)}</small></button>`).join('');
  }
  function exportReport(){
    const headers=['Reference','Applicant','Email','Institute','Department','Submitted','Status','Due','Reviewer 1','Vote 1','Reviewer 2','Vote 2','Reviewer 3','Vote 3','Document issues'];
    const quote=value=>`"${String(value??'').replace(/"/g,'""')}"`;
    const rows=syncRecords().map(record=>[record.id,record.applicant,record.email,record.institute,record.department,record.submittedAt,stageLabels[record.stage],record.dueAt,...record.reviewers.flatMap(item=>[item.name,item.vote]),missingChecks(record)]);
    const blob=new Blob([[headers,...rows].map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=`publication-award-report-${new Date().toISOString().slice(0,10)}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function render() {
    const allRecords=syncRecords(),role=roleSelect.value,filter=filterSelect.value;
    const records=allRecords.filter(record=>!record.deletedAt&&!record.archivedAt);
    const pool=filter==='archive'?allRecords.filter(record=>record.archivedAt&&!record.deletedAt):filter==='trash'?allRecords.filter(record=>record.deletedAt):records;
    if(adminWorkspace){refreshFilterOptions(allRecords.filter(record=>!record.deletedAt));renderAttention(records);}
    const assigned=pool.filter(record=>roleCanSee(record,role));
    let visible=assigned.filter(record=>['all','archive','trash'].includes(filter)||(filter==='action'&&roleNeedsAction(record,role))||(filter==='complete'&&(role.startsWith('reviewer')?reviewerFor(record,role)?.vote!=='Pending':['approved','rejected'].includes(record.stage)))||(filter==='returned'&&record.stage==='returned'));
    if(adminWorkspace){
      const query=searchInput.value.trim().toLowerCase();
      visible=visible.filter(record=>(!query||[record.applicant,record.id,record.title,record.department,record.email].some(value=>String(value||'').toLowerCase().includes(query)))&&(instituteFilter.value==='all'||record.institute===instituteFilter.value)&&(yearFilter.value==='all'||String(new Date(record.submittedAt).getFullYear())===yearFilter.value)&&(statusFilter.value==='all'||stageLabels[record.stage]===statusFilter.value)&&(reviewerFilter.value==='all'||record.reviewers.some(item=>item.name===reviewerFilter.value)));
      const special=panel.dataset.attentionFilter;
      if(special==='overdue')visible=visible.filter(isOverdue);
      if(special==='due-soon')visible=visible.filter(dueSoon);
      if(special==='duplicates')visible=visible.filter(item=>duplicateReasons(item,records).length);
      if(special==='documents')visible=visible.filter(item=>missingChecks(item)>0);
    }
    document.getElementById('workflow-total').textContent=records.length;
    document.getElementById('workflow-endorsement').textContent=records.filter(item=>['chair_review','dean_review'].includes(item.stage)).length;
    document.getElementById('workflow-urc').textContent=records.filter(item=>item.stage==='urc_review').length;
    document.getElementById('workflow-review').textContent=records.filter(item=>item.stage==='reviewer_review').length;
    document.getElementById('workflow-final').textContent=records.filter(item=>['approved','rejected'].includes(item.stage)).length;
    const stages=[['chair_review','Chair'],['dean_review','Dean'],['urc_review','URC'],['reviewer_review','Reviewers'],['approved','Final result']];
    document.getElementById('workflow-stage-strip').innerHTML=stages.map(([key,label])=>`<article><span>PROCESS STAGE</span><strong>${label}</strong><em>${key==='approved'?records.filter(item=>['approved','rejected'].includes(item.stage)).length:records.filter(item=>item.stage===key).length}</em></article>`).join('');
    document.getElementById('workflow-body').innerHTML=visible.map(record=>{const votes=votesFor(record);const hidden=concealVotes(record,role);const due=hidden&&['approved','rejected'].includes(record.stage)?'Evaluation closed':dueCopy(record);const status=record.deletedAt?'Trash':record.archivedAt?'Archived':displayedStage(record,role),duplicate=directorTools&&role==='urc'&&duplicateReasons(record,records).length;return `<tr><td><strong>${safe(record.applicant)} ${submissionFor(record.id)?.isSampleApplicant?'<em class="workflow-sample-badge">SAMPLE</em>':''}${duplicate?'<em class="workflow-duplicate-badge">DUPLICATE?</em>':''}</strong><small>${safe(record.id)} · ${safe(record.title)}</small></td><td><strong>${safe(record.institute)}</strong><small>${safe(record.department)}</small></td><td><span class="workflow-stage-pill ${hidden?'':safe(record.stage)}">${safe(status)}</span></td><td><strong>${safe(reviewerFor(record,role)?.name||stageOwners[record.stage])}</strong><small>${roleNeedsAction(record,role)?'Needs your action':'View only in this role'}</small></td><td>${hidden?'<span class="reviewer-private">Decisions hidden until you submit</span>':`<div class="workflow-votes"><span class="yes">${votes.approve} approve</span><span class="no">${votes.reject} reject</span><span>${votes.pending} pending</span></div>`}</td><td><span class="workflow-due ${due.includes('overdue')?'overdue':''}">${safe(due)}</span></td><td><button class="workflow-open" type="button" data-workflow-open="${safe(record.id)}">Review <b>→</b></button></td></tr>`;}).join('');
    panel.querySelector('.workflow-table-wrap').hidden=!visible.length;document.getElementById('workflow-empty').hidden=visible.length>0;
    if(reviewerPage){
      const pending=assigned.filter(record=>roleNeedsAction(record,role));
      const completed=assigned.filter(record=>reviewerFor(record,role)?.vote!=='Pending');
      document.getElementById('workflow-total').textContent=assigned.length;
      document.getElementById('workflow-endorsement').textContent=pending.length;
      document.getElementById('workflow-urc').textContent=completed.length;
      document.getElementById('workflow-review').textContent=pending.filter(record=>new Date(record.dueAt)<Date.now()).length;
      document.getElementById('workflow-final').textContent=pending.filter(record=>new Date(record.dueAt)>=Date.now()&&new Date(record.dueAt)-Date.now()<=3*DAY).length;
    } else {
      panel.querySelector('.workflow-metrics').hidden=role.startsWith('reviewer');
      document.getElementById('workflow-stage-strip').hidden=role.startsWith('reviewer');
    }
  }

  function actionButtons(record) {
    const role=roleSelect.value;
    if(record.stage==='chair_review'&&role==='chair')return '<button class="workflow-action-danger" data-workflow-action="return">Send correction request</button><button class="workflow-action-primary" data-workflow-action="chair-endorse">Endorse to Dean</button>';
    if(record.stage==='dean_review'&&role==='dean')return '<button class="workflow-action-danger" data-workflow-action="return">Send correction request</button><button class="workflow-action-primary" data-workflow-action="dean-endorse">Endorse to URC</button>';
    if(record.stage==='urc_review'&&role==='urc')return '<button class="workflow-action-danger" data-workflow-action="return">Send correction request</button><button class="workflow-action-primary" data-workflow-action="assign">Assign reviewers</button>';
    if(record.stage==='reviewer_review'&&/^reviewer[1-3]$/.test(role)){const reviewer=reviewerFor(record,role);return reviewer?.vote==='Pending'?'<span class="workflow-result-note">Read the answers and files, then submit your evaluation using the comment box.</span>':'<span class="workflow-result-note">Your decision has been recorded.</span>';}
    if(concealVotes(record,role))return '<span class="workflow-result-note">This evaluation is closed. Other reviewer decisions remain hidden because you did not submit a review.</span>';
    if(record.stage==='returned'&&role==='faculty')return '<a class="reviewer-dashboard-link" href="publication-tracker.html">Open my application tracker →</a>';
    if(['approved','rejected'].includes(record.stage))return `<span class="workflow-result-note">Final result: <strong>${safe(stageLabels[record.stage])}</strong>. The outcome was calculated automatically after two matching reviewer votes.</span>`;
    return '<span class="workflow-result-note">Switch to the assigned staff role to perform the next action.</span>';
  }

  function directorActionButtons(record,role){
    if(!directorTools||role!=='urc')return '';
    if(record.deletedAt)return '<button class="workflow-action-primary" data-workflow-action="restore-record">Restore record</button>';
    const buttons=[];
    if(record.archivedAt)buttons.push('<button class="workflow-action-secondary" data-workflow-action="unarchive-record">Restore from archive</button>');
    else if(['approved','rejected'].includes(record.stage))buttons.push('<button class="workflow-action-secondary" data-workflow-action="archive-record">Archive record</button>');
    if(record.stage==='reviewer_review')buttons.push('<button class="workflow-action-secondary" data-workflow-action="record-reminder">Record reviewer reminder</button>');
    buttons.push('<button class="workflow-action-danger" data-workflow-action="trash-record">Move to Trash</button>');
    return buttons.join('');
  }

  function renderDialog(id) {
    const record=syncRecords().find(item=>item.id===id);if(!record||!roleCanSee(record,roleSelect.value))return;activeId=id;
    const submission=submissionFor(id);const votes=votesFor(record);
    const role=roleSelect.value,hidden=concealVotes(record,role);
    document.getElementById('workflow-dialog-title').textContent=record.applicant;
    document.getElementById('workflow-dialog-meta').textContent=`${record.id} · ${record.institute} · ${displayedStage(record,role)} · Viewing as ${currentRoleName(role)}`;
    document.getElementById('workflow-summary').innerHTML=`<article><span>Current stage</span><strong>${safe(stageLabels[record.stage])}</strong></article><article><span>Automatic route</span><strong>${safe(record.institute)} Chair → Dean → URC</strong></article><article><span>Reviewer count</span><strong>${votes.approve} approve · ${votes.reject} reject · ${votes.pending} pending</strong></article>`;
    if(hidden){const summary=document.getElementById('workflow-summary');summary.children[0].querySelector('strong').textContent=displayedStage(record,role);summary.children[2].querySelector('strong').textContent='Hidden until you submit your review';}
    document.getElementById('workflow-timeline').innerHTML=[...visibleHistory(record,role)].reverse().map(item=>`<article><i>✓</i><strong>${safe(item.action)}</strong><p>${safe(item.note||'No additional comment.')}</p><small>${safe(item.actor)} · ${formatDate(item.at)}</small></article>`).join('');
    document.getElementById('workflow-reviewers').innerHTML=hidden?'<p class="reviewer-private">Other decisions and comments will appear after you submit your evaluation.</p>':record.reviewers.map(item=>`<article class="workflow-reviewer"><span>REVIEWER ${item.slot}</span><strong>${safe(item.name)}</strong><small class="${item.vote.toLowerCase()}">${safe(item.vote)}${item.at?` · ${dateOnly(item.at)}`:''}</small><p>${safe(item.note||'No comment yet.')}</p></article>`).join('');
    const duplicates=duplicateReasons(record,syncRecords().filter(item=>!item.deletedAt));const duplicateWarning=document.getElementById('workflow-duplicate-warning');duplicateWarning.hidden=!directorTools||role!=='urc'||!duplicates.length;duplicateWarning.innerHTML=duplicates.length?`<strong>Possible duplicate application</strong><p>${duplicates.map(safe).join(' · ')}</p>`:'';
    document.getElementById('workflow-answers').innerHTML=api.questions.filter(question=>question.type!=='file'&&(!question.condition||submission?.visibleQuestionIds?.includes(question.id)||String(submission?.answers?.[question.id]||'').trim())).map(question=>`<article><small>Question ${question.number} · ${safe(question.section)}</small><h4>${safe(question.label)}</h4><p>${safe(api.formatAnswer(question,submission?.answers)||'No answer provided')}</p></article>`).join('');
    const decisionForm=document.getElementById('reviewer-decision-form');decisionForm.hidden=!(record.stage==='reviewer_review'&&reviewerFor(record,role)?.vote==='Pending');decisionForm.reset();document.getElementById('reviewer-comment-error').hidden=true;
    const fileQuestions=api.questions.filter(question=>question.type==='file');
    document.getElementById('workflow-files').innerHTML=fileQuestions.map(question=>{const raw=submission?.files?.[question.id],files=Array.isArray(raw)?raw:raw?[raw]:[];const state=record.documentChecks?.[question.id]||(files.length?'pending':question.required?'missing':'na');const downloads=files.map(file=>`<button type="button" data-workflow-file="${safe(file.id)}">Download ${safe(file.name)}</button>`).join('');return `<article class="workflow-file-check"><div><strong>${safe(question.number)}. ${safe(question.label)}</strong><small>${files.length?`${files.length} uploaded file${files.length===1?'':'s'}`:question.required?'No file uploaded':'Optional · no file uploaded'}</small></div><select data-document-check="${safe(question.id)}" aria-label="Check ${safe(question.label)}"><option value="pending" ${state==='pending'?'selected':''}>Pending check</option><option value="verified" ${state==='verified'?'selected':''}>Verified</option><option value="replace" ${state==='replace'?'selected':''}>Replace file</option><option value="missing" ${state==='missing'?'selected':''}>Missing</option><option value="na" ${state==='na'?'selected':''}>Not applicable</option></select><div class="workflow-file-downloads">${downloads||(question.required?'<span>Applicant must upload this document.</span>':'<span>Optional supporting document.</span>')}</div></article>`;}).join('');
    const canReturn=(record.stage==='chair_review'&&role==='chair')||(record.stage==='dean_review'&&role==='dean')||(record.stage==='urc_review'&&role==='urc');
    const correctionPanel=document.getElementById('workflow-correction-panel');correctionPanel.hidden=!adminWorkspace||!canReturn;
    document.getElementById('workflow-correction-items').innerHTML=api.questions.map(question=>`<option value="${safe(`${question.number}. ${question.label}`)}">${safe(`${question.number}. ${question.label}`)}</option>`).join('');
    document.getElementById('workflow-correction-note').value='';
    const assignPanel=document.getElementById('workflow-assign-panel');assignPanel.hidden=!adminWorkspace||record.stage!=='urc_review'||role!=='urc';
    record.reviewers.forEach((reviewer,index)=>{const input=document.getElementById(`workflow-reviewer-${index+1}`);if(input)input.value=reviewer.name||`Reviewer ${index+1}`;});
    const notesPanel=document.getElementById('workflow-director-notes-panel');notesPanel.hidden=!directorTools||role!=='urc';
    document.getElementById('workflow-director-notes-list').innerHTML=(record.directorNotes||[]).length?(record.directorNotes||[]).slice().reverse().map(note=>`<article><p>${safe(note.text)}</p><small>${safe(formatDate(note.at))}</small></article>`).join(''):'<p class="workflow-file-empty">No private notes yet.</p>';
    document.getElementById('workflow-director-note').value='';document.getElementById('workflow-note-in-packet').checked=Boolean(record.includeDirectorNotes);
    document.getElementById('workflow-action-buttons').innerHTML=actionButtons(record)+directorActionButtons(record,role);
    dialog.querySelector('[data-workflow-routing]').hidden=!directorTools||Boolean(record.deletedAt);
    if(!dialog.open)dialog.showModal();
  }

  function updateQueueStatus(id,status){try{const key='urcAdminSubmissions';const rows=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(rows))return;const row=rows.find(item=>item.id===id);if(row)row.status=status;localStorage.setItem(key,JSON.stringify(rows));}catch{}}
  function saveAction(record,stage,actor,action,note,days=3){record.stage=stage;record.dueAt=addDays(new Date(),days);record.history.push({at:new Date().toISOString(),actor,action,note});const rows=read().map(item=>item.id===record.id?record:item);write(rows);}
  function askNote(message,fallback){const value=prompt(message,fallback);return value===null?null:String(value).trim()||fallback;}

  function performAction(action,reviewComment='') {
    const rows=syncRecords(),record=rows.find(item=>item.id===activeId);if(!record)return;
    const role=roleSelect.value,actor=currentRoleName(role);
    if(action==='save-note'){
      const text=document.getElementById('workflow-director-note').value.trim();if(!text){alert('Enter a private note before saving.');return;}record.directorNotes=record.directorNotes||[];record.directorNotes.push({text,at:new Date().toISOString(),actor:'URC Director'});write(rows);render();renderDialog(record.id);return;
    } else if(action==='trash-record'){
      if(!confirm(`Move ${record.applicant} (${record.id}) to Trash? You can restore it later.`))return;record.deletedAt=new Date().toISOString();record.archivedAt=null;record.history.push({at:record.deletedAt,actor:'URC Director',action:'Moved record to Trash',note:'The record remains recoverable from the Trash view.'});const submissions=allSubmissions(),submission=submissions.find(item=>item.id===record.id);if(submission)submission.deletedAt=record.deletedAt;api.writeSubmissions(submissions);write(rows);dialog.close();render();return;
    } else if(action==='restore-record'){
      record.deletedAt=null;record.history.push({at:new Date().toISOString(),actor:'URC Director',action:'Restored record from Trash',note:'The application returned to its previous workflow stage.'});const submissions=allSubmissions(),submission=submissions.find(item=>item.id===record.id);if(submission)submission.deletedAt=null;api.writeSubmissions(submissions);write(rows);render();renderDialog(record.id);return;
    } else if(action==='archive-record'){
      record.archivedAt=new Date().toISOString();record.history.push({at:record.archivedAt,actor:'URC Director',action:'Archived application',note:`Filed under academic year ${new Date(record.submittedAt).getFullYear()}.`});write(rows);dialog.close();render();return;
    } else if(action==='unarchive-record'){
      record.archivedAt=null;record.history.push({at:new Date().toISOString(),actor:'URC Director',action:'Restored from archive',note:'The application returned to the active records view.'});write(rows);render();renderDialog(record.id);return;
    } else if(action==='record-reminder'){
      record.lastReminderAt=new Date().toISOString();record.history.push({at:record.lastReminderAt,actor:'URC Director',action:'Reviewer reminder recorded',note:`Reminder recorded for pending reviewers: ${record.reviewers.filter(item=>item.vote==='Pending').map(item=>item.name).join(', ')||'None'}. Email delivery will be connected with the backend.`});write(rows);render();renderDialog(record.id);return;
    } else if(action==='chair-endorse'){
      const note=askNote('Optional endorsement comment:','Application checked and endorsed.');if(note===null)return;
      record.chair={status:'Endorsed',note,at:new Date().toISOString()};saveAction(record,'dean_review',`${record.institute} Department Chair`,'Endorsed to Dean',note,3);
    } else if(action==='dean-endorse'){
      const note=askNote('Optional Dean endorsement comment:','Endorsed to the University Research Center.');if(note===null)return;
      record.dean={status:'Endorsed',note,at:new Date().toISOString()};saveAction(record,'urc_review',`${record.institute} Dean`,'Endorsed to URC',note,3);
    } else if(action==='assign'){
      const submission=submissionFor(record.id),fileQuestions=api.questions.filter(question=>question.type==='file');
      const unchecked=fileQuestions.filter(question=>{const raw=submission?.files?.[question.id],files=Array.isArray(raw)?raw:raw?[raw]:[];const state=record.documentChecks?.[question.id]||(files.length?'pending':question.required?'missing':'na');return state!=='verified'&&state!=='na';});
      if(adminWorkspace&&unchecked.length){alert(`Complete the document checklist first. ${unchecked.length} requirement${unchecked.length===1?' is':'s are'} not verified.`);return;}
      let list,days=5;
      if(adminWorkspace){list=[1,2,3].map(slot=>document.getElementById(`workflow-reviewer-${slot}`).value.trim()||`Reviewer ${slot}`);days=Number(document.getElementById('workflow-review-days').value)||5;}
      else {const names=prompt('Enter three reviewer names separated by commas:','Reviewer 1, Reviewer 2, Reviewer 3');if(names===null)return;list=names.split(',').map(item=>item.trim()).filter(Boolean);}
      record.reviewers=record.reviewers.map((item,index)=>({...item,name:list[index]||`Reviewer ${index+1}`}));
      saveAction(record,'reviewer_review','URC staff','Assigned three reviewers',`Independent reviewer evaluation started. Due in ${days} days. Reviewer decisions remain hidden from one another.`,days);
    } else if(action==='return'){
      let note;
      if(adminWorkspace){const items=[...document.getElementById('workflow-correction-items').selectedOptions].map(option=>option.value),instruction=document.getElementById('workflow-correction-note').value.trim();if(!items.length&&!instruction){alert('Select at least one question or document, or enter a correction instruction.');return;}note=[items.length?`Items requiring correction:\n• ${items.join('\n• ')}`:'',instruction].filter(Boolean).join('\n\n');}
      else {note=askNote('State the correction required before returning the application:','Please correct the incomplete application details.');if(note===null)return;}
      record.returnedFrom=record.stage;saveAction(record,'returned',actor,'Returned for correction',note,5);
    } else if(action.startsWith('vote-')){
      const reviewer=reviewerFor(record,role);if(record.stage!=='reviewer_review'||!reviewer||reviewer.vote!=='Pending'||!reviewComment.trim())return;
      const vote=action==='vote-approve'?'Approve':'Reject';const note=reviewComment.trim();
      reviewer.vote=vote;reviewer.note=note;reviewer.at=new Date().toISOString();record.history.push({at:reviewer.at,actor:reviewer.name,action:`Voted ${vote}`,note});
      const votes=votesFor(record);
      if(votes.approve>=2){record.stage='approved';record.dueAt=new Date().toISOString();record.history.push({at:new Date().toISOString(),actor:'Automated majority check',action:'Application approved',note:'At least two of the three reviewers voted Approve.'});updateQueueStatus(record.id,'Approved');}
      else if(votes.reject>=2){record.stage='rejected';record.dueAt=new Date().toISOString();record.history.push({at:new Date().toISOString(),actor:'Automated majority check',action:'Application rejected',note:'At least two of the three reviewers voted Reject.'});updateQueueStatus(record.id,'Rejected');}
      else {record.dueAt=addDays(new Date(),3);if(votes.approve===1&&votes.reject===1)record.history.push({at:new Date().toISOString(),actor:'Automated majority check',action:'Reviewer 3 required',note:'The first decisions are split. The system is waiting for the remaining reviewer.'});}
      write(rows.map(item=>item.id===record.id?record:item));
    }
    render();renderDialog(record.id);
  }

  function printPacket() {
    const record=syncRecords().find(item=>item.id===activeId),submission=submissionFor(activeId);if(!record||!submission)return;
    if(window.URC_FEATURES?.publicationFullPrintPacket){
      return window.URCPublicationPacket.open(record,submission,{hideDecisions:concealVotes(record,roleSelect.value),history:visibleHistory(record,roleSelect.value),stageLabel:displayedStage(record,roleSelect.value),directorNotes:roleSelect.value==='urc'&&record.includeDirectorNotes?record.directorNotes||[]:[]});
    }
    const answers=api.questions.filter(question=>question.type!=='file'&&String(submission.answers?.[question.id]||'').trim()).map(question=>`<tr><th>${question.number}. ${safe(question.label)}</th><td>${safe(api.formatAnswer(question,submission.answers))}</td></tr>`).join('');
    const hidden=concealVotes(record,roleSelect.value);
    const history=visibleHistory(record,roleSelect.value).map(item=>`<li><strong>${safe(item.action)}</strong> — ${safe(item.actor)} (${safe(formatDate(item.at))})<br>${safe(item.note||'')}</li>`).join('');
    const reviewers=hidden?'<tr><td colspan="3">Reviewer decisions are hidden until you submit your evaluation.</td></tr>':record.reviewers.map(item=>`<tr><th>${safe(item.name)}</th><td>${safe(item.vote)}</td><td>${safe(item.note||'—')}</td></tr>`).join('');
    const popup=window.open('','_blank');if(!popup){alert('Allow pop-ups to print the application packet.');return;}
    popup.document.write(`<!doctype html><html><head><title>${safe(record.id)} Publication Award Packet</title><style>body{font-family:Arial,sans-serif;color:#17211d;margin:28px;line-height:1.45}header{border-bottom:4px solid #075438;padding-bottom:15px;margin-bottom:22px}h1{margin:0;color:#075438;font-size:24px}h2{margin-top:28px;font-size:16px;color:#075438}p{margin:5px 0}table{width:100%;border-collapse:collapse;font-size:11px}th,td{padding:8px;border:1px solid #d9dfdb;text-align:left;vertical-align:top}th{width:34%;background:#f3f6f4}li{margin-bottom:9px;font-size:11px}.result{padding:12px;background:#f2f6f3;border:1px solid #cad9d0}.no-print{margin-bottom:18px}button{padding:8px 12px}@media print{.no-print{display:none}}</style></head><body><div class="no-print"><button onclick="window.print()">Print packet</button></div><header><p>FEU University Research Center</p><h1>Publication Award Application Packet</h1><p>${safe(record.id)} · Submitted ${safe(formatDate(record.submittedAt))}</p></header><div class="result"><strong>Current result:</strong> ${safe(stageLabels[record.stage])}<br><strong>Route:</strong> ${safe(record.institute)} Department Chair → ${safe(record.institute)} Dean → URC → Three Reviewers</div><h2>Applicant answers</h2><table>${answers}</table><h2>Reviewer decisions</h2><table><tr><th>Reviewer</th><th>Vote</th><th>Comment</th></tr>${reviewers}</table><h2>Processing history</h2><ol>${history}</ol></body></html>`);
    popup.document.close();popup.focus();
    if(hidden){const result=popup.document.querySelector('.result');result.textContent=`Evaluation: ${displayedStage(record,roleSelect.value)} · Route: ${record.institute} Department Chair → Dean → URC → Reviewers`;}
  }

  function barcodeSvg(value){
    const patterns={'0':'101001101101','1':'110100101011','2':'101100101011','3':'110110010101','4':'101001101011','5':'110100110101','6':'101100110101','7':'101001011011','8':'110100101101','9':'101100101101','A':'110101001011','B':'101101001011','C':'110110100101','D':'101011001011','E':'110101100101','F':'101101100101','G':'101010011011','H':'110101001101','I':'101101001101','J':'101011001101','K':'110101010011','L':'101101010011','M':'110110101001','N':'101011010011','O':'110101101001','P':'101101101001','Q':'101010110011','R':'110101011001','S':'101101011001','T':'101011011001','U':'110010101011','V':'100110101011','W':'110011010101','X':'100101101011','Y':'110010110101','Z':'100110110101','-':'100101011011','*':'100101101101'};
    const encoded=`*${String(value).toUpperCase().replace(/[^0-9A-Z-]/g,'-')}*`;let x=0,rects='';for(const character of encoded){for(const bit of patterns[character]||patterns['-']){if(bit==='1')rects+=`<rect x="${x}" y="0" width="1" height="42"/>`;x+=1;}x+=1;}return `<svg viewBox="0 0 ${x} 42" role="img" aria-label="Reference barcode ${safe(value)}" preserveAspectRatio="none">${rects}</svg>`;
  }

  function printRoutingSheet(){
    const record=syncRecords().find(item=>item.id===activeId),submission=submissionFor(activeId);if(!record||!submission)return;
    const checklist=api.questions.filter(question=>question.type==='file').map(question=>{const raw=submission.files?.[question.id],files=Array.isArray(raw)?raw:raw?[raw]:[],state=record.documentChecks?.[question.id]||(files.length?'Pending check':question.required?'Missing':'Not applicable');return `<tr><td>${safe(question.number)}. ${safe(question.label)}</td><td>${safe(files.map(item=>item.name).join(', ')||'No file uploaded')}</td><td>${safe(state.replace(/^./,letter=>letter.toUpperCase()))}</td></tr>`;}).join('');
    const notes=record.includeDirectorNotes&&(record.directorNotes||[]).length?`<section><h2>Private director notes</h2>${record.directorNotes.map(note=>`<p>${safe(note.text)}</p>`).join('')}</section>`:'';
    const popup=window.open('','_blank');if(!popup){alert('Allow the routing-sheet window to open, then try again.');return;}
    popup.document.write(`<!doctype html><html><head><title>${safe(record.id)} Routing Sheet</title><style>@page{size:A4;margin:15mm}*{box-sizing:border-box}body{margin:0;color:#17392a;font:11px Arial,sans-serif}.tools{margin-bottom:12px}.tools button{padding:9px 14px;color:#fff;background:#075438;border:0;border-radius:6px}header{display:grid;grid-template-columns:54px 1fr auto;gap:12px;align-items:center;padding-bottom:12px;border-bottom:3px solid #bf982f}.mark{height:54px;display:grid;place-items:center;color:#f1ce58;background:#075438;font:bold 18px Georgia}header h1{margin:0;color:#075438;font:700 20px Georgia}header p{margin:3px 0}.ref{font-weight:700;text-align:right}.label{margin:16px 0;padding:13px;border:1px dashed #788b80}.label svg{display:block;width:100%;height:48px;margin:8px 0;fill:#111}.label strong{font-size:15px;letter-spacing:.08em}.summary{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.summary div{padding:8px;background:#f1f5f2;border-left:3px solid #075438}.summary small,.summary strong{display:block}.summary small{color:#718078;text-transform:uppercase;font-size:9px}.summary strong{margin-top:3px}h2{margin:17px 0 7px;color:#075438;font:700 14px Georgia}table{width:100%;border-collapse:collapse}th,td{padding:7px;border:1px solid #cad6ce;text-align:left;vertical-align:top}th{background:#edf3ef}.route{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.sign{min-height:100px;padding:10px;border:1px solid #bfcfc5}.line{margin-top:40px;padding-top:5px;border-top:1px solid #334139}.footer{margin-top:14px;color:#68776e;font-size:9px}.check{font-size:15px}@media print{.tools{display:none}}</style></head><body><div class="tools"><button onclick="window.print()">Print routing sheet</button></div><header><div class="mark">FEU</div><div><p>FAR EASTERN UNIVERSITY</p><h1>Publication Award Routing Sheet</h1><p>University Research Center</p></div><div class="ref">${safe(record.id)}<br>${safe(dateOnly(record.submittedAt))}</div></header><section class="label"><small>DETACHABLE PHYSICAL-FOLDER REFERENCE LABEL</small>${barcodeSvg(record.id)}<strong>${safe(record.id)}</strong><p>${safe(record.applicant)} · ${safe(record.institute)} · ${safe(new Date(record.submittedAt).getFullYear())}</p></section><div class="summary"><div><small>Applicant</small><strong>${safe(record.applicant)}</strong></div><div><small>Institute / Department</small><strong>${safe(record.institute)} · ${safe(record.department)}</strong></div><div><small>Publication</small><strong>${safe(record.title)}</strong></div><div><small>Current stage</small><strong>${safe(stageLabels[record.stage])}</strong></div></div><section><h2>Document checklist</h2><table><thead><tr><th>Requirement</th><th>Attached file</th><th>Director check</th></tr></thead><tbody>${checklist}</tbody></table></section><section><h2>Physical endorsement route</h2><div class="route"><div class="sign"><span class="check">□</span> Department Chair endorsement<div class="line">Signature / date</div></div><div class="sign"><span class="check">□</span> Institute Dean endorsement<div class="line">Signature / date</div></div><div class="sign"><span class="check">□</span> URC receipt and review<div class="line">Signature / date</div></div></div></section>${notes}<p class="footer">Generated from the URC Publication Award pilot. Match this reference with every page in the physical packet.</p></body></html>`);popup.document.close();popup.focus();
  }

  function activate() {
    document.querySelectorAll('[data-admin-view]').forEach(button=>button.classList.toggle('active',button===tab));
    document.querySelectorAll('[data-admin-panel]').forEach(item=>{const active=item===panel;item.hidden=!active;item.classList.toggle('active',active);});
    render();
  }
  tab.addEventListener('click',activate);
  if(reviewerPage){
    document.getElementById('reviewer-pilot-disabled').hidden=true;
    tab.hidden=true;
    panel.hidden=false;panel.classList.add('active');
    panel.querySelector('.workflow-heading h1').textContent='My Publication Award reviews';
    panel.querySelector('.workflow-heading p').textContent='Review your assigned applications, read the supporting documents, and submit an evaluation with your comments.';
    panel.querySelector('.reviewer-dashboard-link').hidden=true;
    panel.querySelector('.workflow-pilot-card small').textContent='Reviewer dashboard preview';
    document.getElementById('workflow-stage-strip').hidden=true;
    roleSelect.innerHTML='<option value="reviewer1">Reviewer 1</option><option value="reviewer2">Reviewer 2</option><option value="reviewer3">Reviewer 3</option>';
    const requested=new URLSearchParams(location.search).get('reviewer');
    roleSelect.value=/^[1-3]$/.test(requested||'')?`reviewer${requested}`:'reviewer1';
    filterSelect.innerHTML='<option value="action">My pending reviews</option><option value="complete">My completed reviews</option><option value="all">All my assignments</option>';
    const metrics=[['My assignments','Assigned applications'],['Pending reviews','Awaiting my decision'],['Completed reviews','My submitted evaluations'],['Overdue reviews','Need attention'],['Due within 3 days','Upcoming deadlines']];
    panel.querySelectorAll('.workflow-metrics article').forEach((article,index)=>{article.querySelector('span').textContent=metrics[index][0];article.querySelector('small').textContent=metrics[index][1];});
    panel.querySelector('.workflow-toolbar>p').textContent='Pilot preview · select a reviewer to try their dashboard.';
  } else if(adminWorkspace){
    document.getElementById('workflow-attention').hidden=false;
    document.getElementById('workflow-advanced-filters').hidden=false;
  }
  document.getElementById('reviewer-decision-form').addEventListener('submit',event=>{
    event.preventDefault();
    const comment=document.getElementById('reviewer-comment');
    if(!comment.value.trim()){document.getElementById('reviewer-comment-error').hidden=false;comment.focus();return;}
    const action=event.submitter?.value;
    if(['vote-approve','vote-reject'].includes(action))performAction(action,comment.value);
  });
  roleSelect.addEventListener('change',()=>{delete panel.dataset.attentionFilter;render();if(dialog.open&&activeId)renderDialog(activeId);});filterSelect.addEventListener('change',()=>{delete panel.dataset.attentionFilter;render();});
  if(adminWorkspace){
    [searchInput,instituteFilter,yearFilter,statusFilter,reviewerFilter].forEach(control=>control.addEventListener(control===searchInput?'input':'change',()=>{delete panel.dataset.attentionFilter;render();}));
    document.getElementById('workflow-clear-filters').addEventListener('click',()=>{searchInput.value='';[instituteFilter,yearFilter,statusFilter,reviewerFilter].forEach(control=>control.value='all');filterSelect.value='all';delete panel.dataset.attentionFilter;render();});
    document.getElementById('workflow-export-report').addEventListener('click',exportReport);
    document.getElementById('workflow-attention-cards').addEventListener('click',event=>{const button=event.target.closest('[data-attention-filter]');if(!button)return;const key=button.dataset.attentionFilter;searchInput.value='';[instituteFilter,yearFilter,statusFilter,reviewerFilter].forEach(control=>control.value='all');roleSelect.value='urc';filterSelect.value=key==='action'?'action':key==='returned'?'returned':'all';if(['overdue','due-soon','duplicates','documents'].includes(key))panel.dataset.attentionFilter=key;else delete panel.dataset.attentionFilter;render();panel.querySelector('.workflow-table-wrap').scrollIntoView({behavior:'smooth',block:'start'});});
  }
  document.getElementById('workflow-body').addEventListener('click',event=>{const button=event.target.closest('[data-workflow-open]');if(button)renderDialog(button.dataset.workflowOpen);});
  dialog.querySelector('[data-workflow-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',async event=>{
    const action=event.target.closest('[data-workflow-action]');if(action){performAction(action.dataset.workflowAction);return;}
    if(event.target.closest('[data-workflow-routing]')){printRoutingSheet();return;}
    if(event.target.closest('[data-workflow-print]')){printPacket();return;}
    const download=event.target.closest('[data-workflow-file]');if(!download)return;download.disabled=true;download.textContent='Preparing…';try{const file=await api.getFile(download.dataset.workflowFile);if(!file)throw new Error();const url=URL.createObjectURL(file.blob);const link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{alert('This file is no longer available in this browser.');}finally{download.disabled=false;download.textContent='Download';}
  });
  dialog.addEventListener('change',event=>{const rows=syncRecords(),record=rows.find(item=>item.id===activeId);if(!record)return;if(event.target.id==='workflow-note-in-packet'){record.includeDirectorNotes=event.target.checked;write(rows);return;}const select=event.target.closest('[data-document-check]');if(!select)return;record.documentChecks=record.documentChecks||{};record.documentChecks[select.dataset.documentCheck]=select.value;const question=api.questions.find(item=>item.id===select.dataset.documentCheck);record.history.push({at:new Date().toISOString(),actor:currentRoleName(roleSelect.value),action:'Updated document checklist',note:`${question?.label||'Document'}: ${select.options[select.selectedIndex].text}`});write(rows.map(item=>item.id===record.id?record:item));render();renderDialog(record.id);});
  document.addEventListener('urc:publication-submitted',render);
  api.ensureDemoSubmissions().then(()=>{render();if(new URLSearchParams(location.search).get('view')==='publication-workflow')activate();}).catch(console.error);
})();
