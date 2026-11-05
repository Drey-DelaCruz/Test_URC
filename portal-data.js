(() => {
  const CONTENT_KEY = 'urcPortalContent';
  const SAVED_KEY = 'urcSavedOpportunities';
  const RECENT_KEY = 'urcRecentItems';
  const READ_NOTICES_KEY = 'urcReadNotices';

  const seed = {
    opportunities: [
      { id:'research-assistance-2027', title:'Research Assistance Grant 2027', type:'Grant', audience:'Faculty', field:'All disciplines', deadline:'2026-11-28', status:'Open', featured:true, description:'Funding and guided support for research projects responding to academic and community needs.', url:'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=3F6kgO7V4EaddTfEe-m3zEV-nJ604c1LvyQE6nj6rdlUMjVYMUdRVjBBTUFUUjhOWUE0N0ZGSzBLWC4u' },
      { id:'publication-award', title:'Application for Publication Award 2026', type:'Award', audience:'Faculty', field:'Scholarly publishing', deadline:'2026-12-15', status:'Open', featured:false, description:'Recognition for FEU researchers publishing in reputable peer-reviewed journals.', url:'publication-award.html' },
      { id:'thesis-dissertation', title:'Thesis and Dissertation Grant', type:'Grant', audience:'Students', field:'Graduate research', deadline:'2027-01-30', status:'Open', featured:false, description:'Milestone-based assistance for graduate researchers completing thesis or dissertation work.', url:'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=3F6kgO7V4EaddTfEe-m3zEV-nJ604c1LvyQE6nj6rdlUMzZFU0NCMEFaWVE2RkJKRFAwUVlHT0lYTy4u' },
      { id:'conference-subsidy', title:'Application for Conference Subsidy 2026', type:'Conference', audience:'Faculty', field:'All disciplines', deadline:'2027-02-12', status:'Open', featured:false, description:'Support for presenting FEU research at qualified local and international conferences.', url:'conference-subsidy.html' },
      { id:'student-poster-forum', title:'Student Research Poster Forum', type:'Event', audience:'Students', field:'Multidisciplinary', deadline:'2027-02-27', status:'Upcoming', featured:false, description:'A campus showcase for emerging student research, visual abstracts, and mentor feedback.', url:'#' },
      { id:'ethics-clinic', title:'Research Ethics Consultation Clinic', type:'Training', audience:'Everyone', field:'Research ethics', deadline:'2027-03-05', status:'Upcoming', featured:false, description:'Small-group consultations for ethics protocols, consent materials, and responsible research practice.', url:'mailto:urc@feu.edu.ph' }
    ],
    announcements: [
      { id:'a1', title:'Research Assistance Grant 2027 is now open', date:'2026-10-10', category:'Opportunity', body:'Review the program requirements and prepare your project documents before the November deadline.', url:'opportunities.html' },
      { id:'a2', title:'R training series registration', date:'2026-10-06', category:'Training', body:'Build practical data-analysis skills through the upcoming URC learning series.', url:'news.html' },
      { id:'a3', title:'Updated researcher resources', date:'2026-09-29', category:'Resource', body:'The URC primer and reporting guidance have been refreshed for the new academic cycle.', url:'index.html#resources' }
    ],
    publications: [
      { id:'p1', title:'Digital Learning Readiness in Philippine Higher Education', authors:'M. Santos, A. Reyes', department:'Institute of Technology', year:2026, topic:'Education Technology', type:'Journal Article', abstract:'A mixed-method examination of institutional readiness, student access, and teaching practice in digitally mediated learning.' },
      { id:'p2', title:'Urban Heritage, Memory, and Community Participation', authors:'P. Lim, C. Mendoza', department:'Institute of Arts and Sciences', year:2026, topic:'Culture and Society', type:'Research Report', abstract:'Explores community-led approaches to preserving urban heritage while supporting inclusive development.' },
      { id:'p3', title:'Sustainable Service Design for Philippine Hospitality', authors:'B. Cruz', department:'Business Administration', year:2025, topic:'Sustainability', type:'Conference Paper', abstract:'Presents a service-design framework connecting environmental responsibility with guest experience.' },
      { id:'p4', title:'Student Well-being and Campus Belonging', authors:'S. Navarro, L. Ramos', department:'Institute of Health Sciences', year:2025, topic:'Health and Well-being', type:'Journal Article', abstract:'Investigates the relationship between belonging, peer networks, and well-being among university students.' },
      { id:'p5', title:'Responsible AI Practices for University Research', authors:'R. Garcia', department:'Institute of Technology', year:2026, topic:'Artificial Intelligence', type:'Working Paper', abstract:'A practical framework for transparent, ethical, and accountable use of generative AI in academic research.' },
      { id:'p6', title:'Community-Based Disaster Communication', authors:'N. Flores, P. Aquino', department:'Institute of Education', year:2024, topic:'Community Resilience', type:'Research Report', abstract:'Documents participatory communication strategies for improving disaster readiness in local communities.' }
    ],
    people: [
      { id:'s1', name:'Dr. Elena Marquez', role:'Director, University Research Center', area:'Research strategy and institutional partnerships', email:'urc@feu.edu.ph', initials:'EM' },
      { id:'s2', name:'Prof. Adrian Villanueva', role:'Research Development Coordinator', area:'Grant development and proposal consultations', email:'urc@feu.edu.ph', initials:'AV' },
      { id:'s3', name:'Ms. Camille Torres', role:'Research Programs Officer', area:'Training, events, and researcher engagement', email:'urc@feu.edu.ph', initials:'CT' },
      { id:'s4', name:'Mr. Daniel Yu', role:'Publications and Data Officer', area:'Publication support and research information', email:'urc@feu.edu.ph', initials:'DY' }
    ]
  };

  const clone = value => JSON.parse(JSON.stringify(value));
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
    catch { return fallback; }
  };
  const getContent = () => {
    const content = { ...clone(seed), ...read(CONTENT_KEY, {}) };
    const conference = content.opportunities?.find(item => item.id === 'conference-subsidy');
    if (conference && conference.url !== 'conference-subsidy.html') {
      conference.title = 'Application for Conference Subsidy 2026';
      conference.url = 'conference-subsidy.html';
      localStorage.setItem(CONTENT_KEY, JSON.stringify(content));
    }
    const publication = content.opportunities?.find(item => item.id === 'publication-award');
    if (publication && publication.url !== 'publication-award.html') {
      publication.title = 'Application for Publication Award 2026';
      publication.url = 'publication-award.html';
      localStorage.setItem(CONTENT_KEY, JSON.stringify(content));
    }
    return content;
  };
  const saveContent = content => localStorage.setItem(CONTENT_KEY, JSON.stringify(content));
  const getSaved = () => read(SAVED_KEY, []);
  const toggleSaved = id => {
    const saved = getSaved();
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id];
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    return next;
  };
  const trackRecent = item => {
    const recent = read(RECENT_KEY, []).filter(entry => entry.id !== item.id);
    recent.unshift({ ...item, viewedAt:new Date().toISOString() });
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 6)));
  };
  const getRecent = () => read(RECENT_KEY, []);
  const getReadNotices = () => read(READ_NOTICES_KEY, []);
  const markNoticeRead = id => {
    const readIds = [...new Set([...getReadNotices(), id])];
    localStorage.setItem(READ_NOTICES_KEY, JSON.stringify(readIds));
    return readIds;
  };
  const resetContent = () => localStorage.removeItem(CONTENT_KEY);

  window.URCData = { seed:clone(seed), getContent, saveContent, resetContent, getSaved, toggleSaved, trackRecent, getRecent, getReadNotices, markNoticeRead };
})();
