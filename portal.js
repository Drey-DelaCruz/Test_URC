(() => {
  const data = window.URCData;
  if (!data) return;
  const content = data.getContent();
  const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
  const formatDate = value => new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric'}).format(new Date(`${value}T00:00:00`));
  const daysUntil = value => Math.ceil((new Date(`${value}T23:59:59`) - new Date()) / 86400000);

  const menu = document.querySelector('.portal-menu');
  const links = document.querySelector('.portal-links');
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!open));
    links?.classList.toggle('open', !open);
  });

  const opportunityCard = opportunity => {
    const saved = data.getSaved().includes(opportunity.id);
    const remaining = daysUntil(opportunity.deadline);
    const urgency = remaining >= 0 && remaining <= 21 ? 'red' : 'gold';
    return `<article class="portal-card" data-opportunity="${escapeHtml(opportunity.id)}" data-search="${escapeHtml(`${opportunity.title} ${opportunity.type} ${opportunity.audience} ${opportunity.field}`.toLowerCase())}">
      <div class="card-meta"><span class="pill">${escapeHtml(opportunity.type)}</span><span class="pill ${urgency}">${remaining < 0 ? 'Closed' : `${remaining} days left`}</span></div>
      <h3>${escapeHtml(opportunity.title)}</h3><p>${escapeHtml(opportunity.description)}</p>
      <div class="card-foot"><small>Deadline · ${formatDate(opportunity.deadline)}</small><div class="card-actions"><button class="icon-action ${saved ? 'saved' : ''}" type="button" data-save="${escapeHtml(opportunity.id)}" aria-label="${saved ? 'Remove from' : 'Add to'} saved opportunities">${saved ? '★' : '☆'}</button><a class="primary-action" href="${escapeHtml(opportunity.url)}" ${opportunity.url.startsWith('http') ? 'target="_blank" rel="noopener"' : ''} data-open-opportunity="${escapeHtml(opportunity.id)}">View</a></div></div>
    </article>`;
  };

  const bindOpportunityActions = root => {
    root.querySelectorAll('[data-save]').forEach(button => button.addEventListener('click', () => {
      const saved = data.toggleSaved(button.dataset.save);
      const active = saved.includes(button.dataset.save);
      button.classList.toggle('saved', active);
      button.textContent = active ? '★' : '☆';
      button.setAttribute('aria-label', `${active ? 'Remove from' : 'Add to'} saved opportunities`);
      document.dispatchEvent(new CustomEvent('urc:savedChanged'));
    }));
    root.querySelectorAll('[data-open-opportunity]').forEach(link => link.addEventListener('click', () => {
      const item = content.opportunities.find(entry => entry.id === link.dataset.openOpportunity);
      if (item) data.trackRecent({ id:item.id, title:item.title, type:'Opportunity', url:'opportunities.html' });
    }));
  };

  const opportunityGrid = document.getElementById('opportunity-grid');
  if (opportunityGrid) {
    const render = () => {
      const query = (document.getElementById('opportunity-search')?.value || '').trim().toLowerCase();
      const audience = document.getElementById('audience-filter')?.value || 'all';
      const type = document.getElementById('type-filter')?.value || 'all';
      const matches = content.opportunities.filter(item => (!query || `${item.title} ${item.description} ${item.field}`.toLowerCase().includes(query)) && (audience === 'all' || item.audience === audience || item.audience === 'Everyone') && (type === 'all' || item.type === type));
      opportunityGrid.innerHTML = matches.length ? matches.map(opportunityCard).join('') : '<div class="empty-state"><strong>No matching opportunities</strong><p>Try a different keyword or filter.</p></div>';
      bindOpportunityActions(opportunityGrid);
      const count = document.getElementById('opportunity-count');
      if (count) count.textContent = `${matches.length} opportunit${matches.length === 1 ? 'y' : 'ies'}`;
    };
    ['opportunity-search','audience-filter','type-filter'].forEach(id => document.getElementById(id)?.addEventListener(id.includes('search') ? 'input' : 'change', render));
    render();
  }

  const calendarGrid = document.getElementById('calendar-grid');
  if (calendarGrid) {
    const dated = content.opportunities.filter(item => item.deadline).sort((a,b) => a.deadline.localeCompare(b.deadline));
    const focusDate = dated.find(item => daysUntil(item.deadline) >= 0)?.deadline || dated[0]?.deadline || new Date().toISOString().slice(0,10);
    const focus = new Date(`${focusDate}T00:00:00`);
    const year = focus.getFullYear(), month = focus.getMonth();
    document.getElementById('calendar-month').textContent = new Intl.DateTimeFormat('en-PH',{month:'long',year:'numeric'}).format(focus);
    const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const first = new Date(year,month,1).getDay(), days = new Date(year,month+1,0).getDate();
    const deadlines = new Map(dated.filter(item => new Date(`${item.deadline}T00:00:00`).getMonth() === month).map(item => [Number(item.deadline.slice(-2)),item]));
    calendarGrid.innerHTML = weekdays.map(day => `<span class="weekday">${day}</span>`).join('') + Array(first).fill('<span></span>').join('') + Array.from({length:days},(_,index) => `<span class="${deadlines.has(index+1) ? 'deadline' : ''}" title="${escapeHtml(deadlines.get(index+1)?.title || '')}">${index+1}</span>`).join('');
    const deadlineList = document.getElementById('deadline-list');
    deadlineList.innerHTML = dated.slice(0,5).map(item => `<div class="deadline-item"><time>${item.deadline.slice(5,7)}<br>${item.deadline.slice(8,10)}</time><div><strong>${escapeHtml(item.title)}</strong><small>${formatDate(item.deadline)}</small></div><button class="primary-action" type="button" data-calendar="${escapeHtml(item.id)}">Add to calendar</button></div>`).join('');
    deadlineList.querySelectorAll('[data-calendar]').forEach(button => button.addEventListener('click', () => {
      const item = content.opportunities.find(entry => entry.id === button.dataset.calendar);
      const date = item.deadline.replaceAll('-','');
      const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//FEU URC//Research Portal//EN\r\nBEGIN:VEVENT\r\nUID:${item.id}@feu-urc.local\r\nDTSTART;VALUE=DATE:${date}\r\nDTEND;VALUE=DATE:${date}\r\nSUMMARY:${item.title}\r\nDESCRIPTION:${item.description}\r\nEND:VEVENT\r\nEND:VCALENDAR`;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));
      link.download = `${item.id}.ics`;
      link.click();
      URL.revokeObjectURL(link.href);
    }));
  }

  const repositoryGrid = document.getElementById('repository-grid');
  if (repositoryGrid) {
    const render = () => {
      const query = (document.getElementById('repository-search')?.value || '').toLowerCase();
      const year = document.getElementById('year-filter')?.value || 'all';
      const department = document.getElementById('department-filter')?.value || 'all';
      const matches = content.publications.filter(item => (!query || `${item.title} ${item.authors} ${item.topic} ${item.abstract}`.toLowerCase().includes(query)) && (year === 'all' || String(item.year) === year) && (department === 'all' || item.department === department));
      repositoryGrid.innerHTML = matches.length ? matches.map(item => `<article class="portal-card"><div class="card-meta"><span class="pill">${escapeHtml(item.type)}</span><span class="pill gold">${item.year}</span></div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.abstract)}</p><div class="card-foot"><small>${escapeHtml(item.authors)} · ${escapeHtml(item.department)}</small><button class="icon-action" type="button" data-track-publication="${escapeHtml(item.id)}" aria-label="Record as recently viewed">↗</button></div></article>`).join('') : '<div class="empty-state">No publications match your filters.</div>';
      repositoryGrid.querySelectorAll('[data-track-publication]').forEach(button => button.addEventListener('click', () => {
        const item = content.publications.find(entry => entry.id === button.dataset.trackPublication);
        data.trackRecent({id:item.id,title:item.title,type:'Publication',url:'repository.html'});
        button.textContent = '✓';
      }));
    };
    ['repository-search','year-filter','department-filter'].forEach(id => document.getElementById(id)?.addEventListener(id.includes('search') ? 'input' : 'change', render));
    render();
  }

  const peopleGrid = document.getElementById('people-grid');
  if (peopleGrid) peopleGrid.innerHTML = content.people.map(person => `<article class="person-card"><span class="person-avatar">${escapeHtml(person.initials)}</span><div><h3>${escapeHtml(person.name)}</h3><p>${escapeHtml(person.role)}</p><small>${escapeHtml(person.area)}</small><a href="mailto:${escapeHtml(person.email)}">${escapeHtml(person.email)} →</a></div></article>`).join('');

  const managedAnnouncements = document.getElementById('managed-announcements');
  if (managedAnnouncements) managedAnnouncements.innerHTML = content.announcements.map(item => `<article class="portal-card"><div class="card-meta"><span class="pill">${escapeHtml(item.category)}</span><span class="pill gold">${formatDate(item.date)}</span></div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.body)}</p><div class="card-foot"><small>University Research Center</small><a class="primary-action" href="${escapeHtml(item.url)}">Open →</a></div></article>`).join('');

  const dashboard = document.getElementById('researcher-dashboard');
  if (dashboard) {
    const renderDashboard = () => {
      const savedItems = content.opportunities.filter(item => data.getSaved().includes(item.id));
      const savedRoot = document.getElementById('saved-list');
      savedRoot.innerHTML = savedItems.length ? savedItems.map(opportunityCard).join('') : '<div class="empty-state">Save opportunities to build your personal research list.</div>';
      bindOpportunityActions(savedRoot);
      document.getElementById('saved-count').textContent = savedItems.length;
      document.getElementById('deadline-count').textContent = content.opportunities.filter(item => {const days=daysUntil(item.deadline);return days>=0&&days<=30}).length;
      document.getElementById('announcement-count').textContent = content.announcements.length;
      document.getElementById('recent-list-dashboard').innerHTML = data.getRecent().length ? data.getRecent().map(item => `<a class="list-row" href="${escapeHtml(item.url)}"><div><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.type)} · Recently viewed</p></div><span>→</span></a>`).join('') : '<div class="empty-state">Items you explore will appear here.</div>';
      document.getElementById('announcement-list').innerHTML = content.announcements.map(item => `<a class="list-row" href="${escapeHtml(item.url)}"><div><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.body)}</p></div><span>→</span></a>`).join('');
    };
    document.addEventListener('urc:savedChanged', renderDashboard);
    renderDashboard();
  }

  const allSearchItems = [
    ...content.opportunities.map(item => ({title:item.title,meta:`${item.type} · ${item.audience}`,url:'opportunities.html'})),
    ...content.publications.map(item => ({title:item.title,meta:`Publication · ${item.authors}`,url:'repository.html'})),
    ...content.people.map(item => ({title:item.name,meta:item.role,url:'people.html'})),
    ...content.announcements.map(item => ({title:item.title,meta:item.category,url:item.url}))
  ];
  const readIds = data.getReadNotices();
  const unreadCount = content.announcements.filter(item => !readIds.includes(item.id)).length;
  const utility = document.createElement('div');
  utility.innerHTML = `<div class="utility-launcher"><button class="utility-button" type="button" data-utility="search" aria-label="Search the portal">⌕</button><span class="notice-wrap"><button class="utility-button" type="button" data-utility="notifications" aria-label="Open notifications">♢</button>${unreadCount ? `<span class="notice-badge">${unreadCount}</span>` : ''}</span><button class="utility-button" type="button" data-utility="accessibility" aria-label="Accessibility options">Aa</button></div>
  <section class="utility-panel" id="notification-panel" hidden><button class="utility-close" type="button">×</button><h2>Notifications</h2>${content.announcements.map(item => `<article class="notice ${readIds.includes(item.id) ? '' : 'unread'}" data-notice="${escapeHtml(item.id)}"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.body)}</p></article>`).join('')}</section>
  <section class="utility-panel" id="accessibility-panel" hidden><button class="utility-close" type="button">×</button><h2>Accessibility</h2><div class="a11y-options"><button type="button" data-a11y="large-text">Increase text size</button><button type="button" data-a11y="high-contrast">High contrast</button><button type="button" data-a11y="reduce-motion">Reduce motion</button><button type="button" data-a11y="reset">Reset display</button></div></section>
  <section class="global-search-overlay" id="global-search" hidden><div class="global-search-box"><button class="utility-close" type="button">×</button><h2>Search the URC portal</h2><input id="global-search-input" type="search" placeholder="Search opportunities, publications, people…" autocomplete="off"><div class="global-results" id="global-results"></div></div></section>`;
  document.body.append(...utility.children);
  const closePanels = () => document.querySelectorAll('.utility-panel,.global-search-overlay').forEach(panel => panel.hidden = true);
  document.querySelectorAll('[data-utility]').forEach(button => button.addEventListener('click', () => {
    closePanels();
    const target = button.dataset.utility;
    if (target === 'search') {
      document.getElementById('global-search').hidden = false;
      document.getElementById('global-search-input').focus();
    } else document.getElementById(`${target}-panel`).hidden = false;
  }));
  document.querySelectorAll('.utility-close').forEach(button => button.addEventListener('click', closePanels));
  document.querySelectorAll('[data-notice]').forEach(notice => notice.addEventListener('click', () => { data.markNoticeRead(notice.dataset.notice); notice.classList.remove('unread'); }));
  document.querySelectorAll('[data-a11y]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.a11y;
    if (key === 'reset') ['large-text','high-contrast','reduce-motion'].forEach(name => document.body.classList.remove(name));
    else document.body.classList.toggle(key);
    localStorage.setItem('urcAccessibility', JSON.stringify([...document.body.classList].filter(name => ['large-text','high-contrast','reduce-motion'].includes(name))));
  }));
  try { JSON.parse(localStorage.getItem('urcAccessibility') || '[]').forEach(name => document.body.classList.add(name)); } catch {}
  const globalInput = document.getElementById('global-search-input');
  const globalResults = document.getElementById('global-results');
  globalInput.addEventListener('input', () => {
    const query = globalInput.value.trim().toLowerCase();
    const matches = query ? allSearchItems.filter(item => `${item.title} ${item.meta}`.toLowerCase().includes(query)).slice(0,10) : [];
    globalResults.innerHTML = matches.length ? matches.map(item => `<a class="global-result" href="${escapeHtml(item.url)}"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.meta)}</small></a>`).join('') : `<div class="empty-state">${query ? 'No matching results.' : 'Start typing to search the portal.'}</div>`;
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closePanels(); if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); document.querySelector('[data-utility="search"]').click(); } });
})();
