(() => {
  const FORM_ID = 'publication-award-2026';
  const FORM_TITLE = 'Application for Publication Award 2026';
  const SUBMISSIONS_KEY = 'urcPublicationSubmissionsV1';
  const DB_NAME = 'urcPublicationFiles';
  const STORE_NAME = 'files';
  const institutes = ['IABF','IARFA','IAS','IE','IHSN','ITHM','IL',...(window.URC_FEATURES?.publicationOtherInstitutes?['Others']:[])];
  const instituteOther = id => window.URC_FEATURES?.publicationOtherInstitutes ? {id:`${id}Other`,label:'Please specify your institute',placeholder:'Enter the full name of your institute'} : undefined;
  const authorDetailOther = (id, detail) => window.URC_FEATURES?.publicationOtherAuthorDetails ? {id:`${id}Other`,label:`Please specify your ${detail}`,placeholder:`Enter your ${detail}`,error:`Please specify your ${detail}.`} : undefined;
  const formatAnswer = (question,answers={}) => answers[question.id]==='Others'&&question.other&&String(answers[question.other.id]||'').trim()?`Others — ${answers[question.other.id]}`:String(answers[question.id]||'');
  const instituteFor = (answers={}) => answers.feuAuthorInstitute==='Others'?String(answers.feuAuthorInstituteOther||'Others').trim():String(answers.feuAuthorInstitute||'');
  const sexes = ['Male','Female','Prefer not to say'];
  const statuses = ['Regular Full Time (RFT)','Lecturer Full Time (LFT)','LFT (Tenure-Track)','Research Fellow','Non-Teaching Personnel','Adjunct Professor','Lecturer Part Time (LPT)','Student Collaborator'];
  const mainDepartments = ['Accountancy','Architecture','Biology (UGS)','Biology (GS)','Business Administration','Business Economics and HROD','Communication (UGS)','Communication (GS)','Education (Graduate Studies and Transnational Education)','Education (Undergraduate Studies)','Fine Arts','Hospitality Management (UGS)','Hospitality Management (GS)','Interdisciplinary Studies','Internal Auditing','International Studies','Language and Literature','Mathematics','Master of Business Administration','Medical Technology','Nursing (GS)','Nursing (UGS)','Nutrition and Dietetics','Pharmacy','Political Science','Psychology (Graduate Studies)','Psychology (Undergraduate Studies)','Tourism Management','Wellness and Recreation Program'];
  const primaryStatuses = [...statuses,...(window.URC_FEATURES?.publicationOtherAuthorDetails?['Others']:[])];
  const primaryDepartments = [...mainDepartments,...(window.URC_FEATURES?.publicationOtherAuthorDetails?['Others']:[])];
  const coauthor1Departments = ['Accountancy','Architecture','Biology','Business Administration','Communication','Education (Graduate Studies and Transnational Education)','Education (Undergraduate Studies)','Fine Arts','Hotel Restaurant Management','Interdisciplinary Studies','Internal Auditing','Language and Literature','Mathematics','Medical Technology','Nursing (UGS)','Nursing (GS)','Nutrition and Dietetics','Pharmacy','Political Science','Psychology (Graduate Studies)','Psychology (Undergraduate Studies)','Tourism Management','Wellness and Recreation Program'];
  const coauthor2Departments = ['Accountancy','Architecture','Biology (UGS)','Biology (GS)','Business Administration','Business Economics','Communication (UGS)','Communication (GS)','Education (Graduate Studies and Transnational Education)','Education (Undergraduate Studies)','Fine Arts','Hospitality Management (UGS)','Hospitality Management (GS)','Interdisciplinary Studies','Internal Auditing','International Studies','Language and Literature','Mathematics','Medical Technology','Nursing (UGS)','Nursing (GS)','Nutrition and Dietetics','Pharmacy','Psychology (Graduate Studies)','Psychology (Undergraduate Studies)','Tourism Management','Wellness and Recreation Program'];
  const coauthor3Departments = [...coauthor2Departments.slice(0,23),'Political Science',...coauthor2Departments.slice(23)];
  const coauthor4Departments = ['Accountancy','Architecture','Biology (UGS)','Biology (GS)','Business Administration','Communication (UGS)','Communication (GS)','Education (Graduate Studies and Transnational Education)','Education (Undergraduate Studies)','Fine Arts','Hospitality Management (UGS)','Hospitality Management (GS)','Interdisciplinary Studies','Internal Auditing','International Studies','Language and Literature','Mathematics','Master of Business Administration','Medical Technology','Nursing (UGS)','Nursing (GS)','Pharmacy','Nutrition and Dietetics','Political Science','Psychology (Graduate Studies)','Psychology (Undergraduate Studies)','Tourism Management','Wellness and Recreation Program'];
  const coauthorDepartments = [coauthor1Departments,coauthor2Departments,coauthor3Departments,coauthor4Departments,coauthor4Departments,coauthor4Departments,coauthor4Departments,coauthor4Departments];

  const questions = [
    { id:'agreement', number:1, section:'Before you begin', label:'I have read, understood, and agree to the policies and guidelines for this application.', type:'choice', required:true, options:['I understand and agree.','No, I do not agree.'] },
    { id:'privacyConsent', number:2, section:'Before you begin', label:'Acknowledgement and Consent', type:'choice', required:true, help:'Have you read, understood, and agreed to the instructions and Privacy Notice to proceed with your application?', options:['Yes, I understood and would like to proceed with the application.','No, I do not understand the policies and agreements and do not wish to proceed at this time.'] },
    { id:'feuAuthor', number:3, section:'Author information', label:'FEU Author', type:'text', required:true, help:'Surname, First Name, Middle Initial' },
    { id:'feuAuthorSex', number:4, section:'Author information', label:'FEU Author Sex', type:'choice', required:true, options:sexes },
    { id:'feuAuthorInstitute', number:5, section:'Author information', label:'FEU Author Institute', type:'choice', required:true, options:institutes, other:instituteOther('feuAuthorInstitute') },
    { id:'feuAuthorStatus', number:6, section:'Author information', label:'FEU Author Status', type:'choice', required:true, options:primaryStatuses, other:authorDetailOther('feuAuthorStatus','author status') },
    { id:'feuAuthorDepartment', number:7, section:'Author information', label:'FEU Author Department', type:'choice', required:true, options:primaryDepartments, other:authorDetailOther('feuAuthorDepartment','department') },
    { id:'addCoauthor', number:8, section:'Author information', label:'Would you like to add a Co-Author?', type:'choice', required:true, help:'Add FEU faculty members or students only. Do not register external collaborators.', options:['Yes','No'] }
  ];

  for (let author = 1; author <= 8; author += 1) {
    const firstNumber = 9 + ((author - 1) * 6);
    const controller = author === 1 ? 'addCoauthor' : `addCoauthor${author}`;
    const condition = { id:controller, value:'Yes' };
    questions.push(
      { id:`coauthor${author}Name`, number:firstNumber, section:`Co-Author ${author}`, label:`Co-Author ${author}`, type:'text', required:true, help:`Surname, First Name, Middle Initial${author >= 4 ? ' (Put N/A if none)' : ''}`, condition },
      { id:`coauthor${author}Sex`, number:firstNumber+1, section:`Co-Author ${author}`, label:`Co-Author ${author} Sex`, type:'choice', required:true, options:sexes, condition },
      { id:`coauthor${author}Institute`, number:firstNumber+2, section:`Co-Author ${author}`, label:`Co-Author ${author} Institute`, type:'choice', required:true, options:institutes, condition, other:instituteOther(`coauthor${author}Institute`) },
      { id:`coauthor${author}Status`, number:firstNumber+3, section:`Co-Author ${author}`, label:`Co-Author ${author} Status`, type:'choice', required:true, options:statuses, condition },
      { id:`coauthor${author}Department`, number:firstNumber+4, section:`Co-Author ${author}`, label:`Co-Author ${author} Department`, type:'choice', required:true, options:coauthorDepartments[author-1], condition },
      { id:`addCoauthor${author+1}`, number:firstNumber+5, section:`Co-Author ${author}`, label:'Add another Co-Author?', type:'choice', required:true, options:['Yes','No'], condition }
    );
  }

  questions.push(
    { id:'additionalCoauthors', number:57, section:'Additional co-authors', label:'For additional Co-Authors, follow the format below and use commas to separate authors.', type:'textarea', required:true, help:'Surname, First Name - Sex - Institute - Status - Department', condition:{ id:'addCoauthor9', value:'Yes' } },
    { id:'academicTerm', number:58, section:'Publication information', label:'Academic Term Submitted', type:'choice', required:false, help:'1 - First Semester, 2 - Second Semester, 3 - Midyear', options:['1 - First Semester','2 - Second Semester','3 - Midyear'] },
    { id:'applicationYear', number:59, section:'Publication information', label:'Year of Application', type:'choice', required:true, options:['2026','2027','2028','2029','2030','2031','2032','2033','2034','2035','2036'] },
    { id:'fullCitation', number:60, section:'Publication information', label:'Full Citation of Published Work', type:'textarea', required:true, help:'Must be in APA 7th Edition.' },
    { id:'publicationType', number:61, section:'Publication information', label:'Type of Publication', type:'choice', required:true, options:['Research Article','Conference Proceedings','Book Chapters','Systematic Review / Meta-Analysis','Notes','Letters','Surveys','Creative Works'] },
    { id:'indexCategory', number:62, section:'Publication information', label:'Index / Category', type:'choice', required:true, options:['Scopus','Web of Science / Clarivate','International Refereed','National Refereed','FEU Journal'] },
    { id:'publicationYear', number:63, section:'Publication information', label:'Year of Publication', type:'date', required:true },
    { id:'publisherJournal', number:64, section:'Publication information', label:'Publisher / Journal', type:'text', required:true },
    { id:'isbnIssn', number:65, section:'Publication information', label:'ISBN / ISSN', type:'text', required:true },
    { id:'sdg', number:66, section:'Publication information', label:'Sustainable Development Goals (Choose 1)', type:'choice', required:true, options:['1. No Poverty','2. Zero Hunger','3. Good Health and Well-Being','4. Quality Education','5. Gender Equality','6. Clean Water and Sanitation','7. Affordable and Clean Energy','8. Decent Work and Economic Growth','9. Industry, Innovation and Infrastructure','10. Reduced Inequalities','11. Sustainable Cities and Communities','12. Responsible Consumption and Production','13. Climate Action','14. Life Below Water','15. Life on Land','16. Peace, Justice and Strong Institutions','17. Partnerships for the Goals'] },
    { id:'doiLink', number:67, section:'Publication information', label:'DOI / Link', type:'text', required:true },
    { id:'feuFunded', number:68, section:'Funding and collaboration', label:'Was this research funded by any Research Assistance Grant of FEU (PIRI, URAG, AIWP, RMP)?', type:'choice', required:true, options:['Yes','No'] },
    { id:'externallyFunded', number:69, section:'Funding and collaboration', label:'Was this research externally funded?', type:'choice', required:true, options:['Yes','No'] },
    { id:'fundingAgency', number:70, section:'Funding and collaboration', label:'Name of External Funding Agency', type:'text', required:true, help:'Applicable when the research is externally funded.', condition:{ id:'externallyFunded', value:'Yes' } },
    { id:'externalCollaborators', number:71, section:'Funding and collaboration', label:'Do you have external research collaborator/s?', type:'choice', required:false, options:['Yes','No'] },
    { id:'externalInstitutions', number:72, section:'Funding and collaboration', label:'Name of Institutions / Universities', type:'textarea', required:true, help:'Example: De La Salle University, University of the Philippines, University of Santo Tomas', condition:{ id:'externalCollaborators', value:'Yes' } },
    { id:'publishedResearch', number:73, section:'Supporting documents', label:'Attach a copy of your published research for the review and approval process.', type:'file', required:true, multiple:true, maxFiles:10, maxSize:1024*1024*1024, sizeLabel:'1 GB', accept:'.doc,.docx,.pdf' },
    { id:'studentConsent', number:74, section:'Supporting documents', label:'For research involving student collaborators, attach the signed consent form.', type:'file', required:false, multiple:false, maxFiles:1, maxSize:10*1024*1024, sizeLabel:'10 MB', accept:'.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf,image/*,video/*,audio/*', help:'Required only when the research involves student collaborators.' }
  );

  if (window.URC_FEATURES?.publicationOtherLongChoices) {
    questions.forEach(question => {
      if (question.type !== 'choice' || !Array.isArray(question.options) || question.options.length < 6 || question.other) return;
      question.options = [...question.options, 'Others'];
      question.other = {
        id:`${question.id}Other`,
        label:'Please specify your answer',
        placeholder:'Enter your answer',
        error:'Please specify your answer.'
      };
    });
  }

  const readAllSubmissions = () => { try { const rows=JSON.parse(localStorage.getItem(SUBMISSIONS_KEY)||'[]'); return Array.isArray(rows)?rows:[]; } catch { return []; } };
  const readSubmissions = () => readAllSubmissions().filter(item=>!item.deletedAt);
  const writeSubmissions = rows => localStorage.setItem(SUBMISSIONS_KEY,JSON.stringify(rows));
  const openDatabase = () => new Promise((resolve,reject)=>{ const request=indexedDB.open(DB_NAME,1); request.onupgradeneeded=()=>{ if(!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME,{keyPath:'id'}); }; request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error); });
  const putFile = async record => { const db=await openDatabase(); return new Promise((resolve,reject)=>{ const request=db.transaction(STORE_NAME,'readwrite').objectStore(STORE_NAME).put(record); request.onsuccess=()=>resolve(record); request.onerror=()=>reject(request.error); }); };
  const getFile = async id => { const db=await openDatabase(); return new Promise((resolve,reject)=>{ const request=db.transaction(STORE_NAME,'readonly').objectStore(STORE_NAME).get(id); request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error); }); };
  const saveSubmission = submission => { const rows=readAllSubmissions().filter(row=>row.id!==submission.id); rows.unshift(submission); writeSubmissions(rows); return submission; };
  const ensureDemoSubmissions = async () => {
    const existing=readAllSubmissions(); if(window.URC_FEATURES?.publicationSampleDataset===false) return existing;
    const now=Date.now();
    const samples=[
      {id:'PUB-2026-410201',applicant:'Dela Cruz, Maria L.',email:'maria.delacruz@feu.edu.ph',submittedAt:new Date(now-86400000).toISOString(),answers:{agreement:'I understand and agree.',privacyConsent:'Yes, I understood and would like to proceed with the application.',feuAuthor:'Dela Cruz, Maria L.',feuAuthorSex:'Female',feuAuthorInstitute:'IAS',feuAuthorStatus:'Regular Full Time (RFT)',feuAuthorDepartment:'Psychology (Undergraduate Studies)',addCoauthor:'No',academicTerm:'1 - First Semester',applicationYear:'2026',fullCitation:'Dela Cruz, M. L. (2026). Student belonging in hybrid universities. Journal of Philippine Education, 18(2), 44-61.',publicationType:'Research Article',indexCategory:'Scopus',publicationYear:'2026-05-12',publisherJournal:'Journal of Philippine Education',isbnIssn:'2782-1184',sdg:'4. Quality Education',doiLink:'https://doi.org/10.1000/jpe.2026.18',feuFunded:'Yes',externallyFunded:'No',externalCollaborators:'No'},fileName:'delacruz-published-research.txt'},
      {id:'PUB-2026-410202',applicant:'Santos, Miguel R.',email:'miguel.santos@feu.edu.ph',submittedAt:new Date(now-172800000).toISOString(),answers:{agreement:'I understand and agree.',privacyConsent:'Yes, I understood and would like to proceed with the application.',feuAuthor:'Santos, Miguel R.',feuAuthorSex:'Male',feuAuthorInstitute:'IABF',feuAuthorStatus:'Lecturer Full Time (LFT)',feuAuthorDepartment:'Business Administration',addCoauthor:'Yes',coauthor1Name:'Reyes, Ana P.',coauthor1Sex:'Female',coauthor1Institute:'IABF',coauthor1Status:'Student Collaborator',coauthor1Department:'Business Administration',addCoauthor2:'No',academicTerm:'2 - Second Semester',applicationYear:'2026',fullCitation:'Santos, M. R., & Reyes, A. P. (2026). Responsible finance adoption among young professionals. Asian Business Review, 9(1), 1-18.',publicationType:'Research Article',indexCategory:'International Refereed',publicationYear:'2026-03-08',publisherJournal:'Asian Business Review',isbnIssn:'2244-9903',sdg:'8. Decent Work and Economic Growth',doiLink:'https://doi.org/10.1000/abr.2026.9',feuFunded:'No',externallyFunded:'Yes',fundingAgency:'ASEAN Research Network',externalCollaborators:'Yes',externalInstitutions:'De La Salle University'},fileName:'santos-publication.txt'}
    ];
    const additional=[
      ['410203','Flores, Andrea P.','IHSN','Nursing (UGS)','dean_review','Community health literacy among urban families.','https://doi.org/10.1000/jpe.2026.18'],
      ['410204','Lim, Carlo S.','IE','Architecture','urc_review','Passive cooling strategies for tropical classrooms.','https://doi.org/10.1000/built.2026.04'],
      ['410205','Navarro, Elena G.','IARFA','Fine Arts','reviewer_review','Digital heritage exhibits and student engagement.','https://doi.org/10.1000/arts.2026.05'],
      ['410206','Garcia, Paolo M.','ITHM','Tourism Management','returned','Accessible tourism practices in Metro Manila.','https://doi.org/10.1000/tour.2026.06'],
      ['410207','Mendoza, Sofia C.','IAS','Communication (UGS)','approved','Media literacy and misinformation resilience.','https://doi.org/10.1000/media.2026.07'],
      ['410208','Ramos, Vincent D.','IL','Language and Literature','chair_review','Media literacy and misinformation resilience.','https://doi.org/10.1000/media.2026.07'],
      ['410209','Aquino, Patricia N.','IABF','Accountancy','rejected','Sustainability reporting among local enterprises.','https://doi.org/10.1000/account.2026.09'],
      ['410210','Torres, Jaime B.','IHSN','Pharmacy','reviewer_review','Medication adherence support through mobile reminders.','https://doi.org/10.1000/health.2026.10'],
      ['410211','Villanueva, Rose T.','IE','Mathematics','urc_review','Visualization approaches for introductory statistics.','https://doi.org/10.1000/math.2026.11'],
      ['410212','Castillo, Noel A.','IARFA','Architecture','dean_review','Adaptive reuse preferences in heritage districts.','https://doi.org/10.1000/design.2026.12'],
      ['410213','Bautista, Grace F.','ITHM','Hospitality Management (UGS)','chair_review','Food-waste reduction practices in teaching kitchens.','https://doi.org/10.1000/food.2026.13'],
      ['410214','Domingo, Luis J.','IAS','Political Science','approved','Youth participation in local policy consultations.','https://doi.org/10.1000/policy.2026.14']
    ];
    additional.forEach(([suffix,applicant,institute,department,demoStage,title,doi],index)=>samples.push({id:`PUB-2026-${suffix}`,applicant,email:`sample${suffix}@feu.edu.ph`,submittedAt:new Date(now-(index+3)*86400000).toISOString(),demoStage,fileName:`sample-${suffix}-publication.txt`,answers:{agreement:'I understand and agree.',privacyConsent:'Yes, I understood and would like to proceed with the application.',feuAuthor:applicant,feuAuthorSex:'Prefer not to say',feuAuthorInstitute:institute,feuAuthorStatus:'Regular Full Time (RFT)',feuAuthorDepartment:department,addCoauthor:'No',academicTerm:index%3===0?'1 - First Semester':'2 - Second Semester',applicationYear:'2026',fullCitation:`${applicant.split(',')[0]}, et al. (2026). ${title} Fictional Demonstration Journal, 1(1), 1-12.`,publicationType:'Research Article',indexCategory:index%2?'Scopus':'International Refereed',publicationYear:'2026-06-01',publisherJournal:'Fictional Demonstration Journal',isbnIssn:'0000-0000',sdg:index%2?'4. Quality Education':'9. Industry, Innovation and Infrastructure',doiLink:doi,feuFunded:index%3===0?'Yes':'No',externallyFunded:'No',externalCollaborators:'No'}}));
    const seeded=[...existing],existingIds=new Set(existing.map(item=>item.id));
    for(const sample of samples){ if(existingIds.has(sample.id))continue;const fileId=`${sample.id}-publishedResearch`; const blob=new Blob([`FICTIONAL DEMONSTRATION FILE for ${sample.applicant}. This is not a real publication.`],{type:'text/plain'}); await putFile({id:fileId,blob,name:sample.fileName,type:'text/plain',size:blob.size,uploadedAt:sample.submittedAt}); seeded.push({id:sample.id,isSampleApplicant:true,sampleKind:'admin-dataset',demoStage:sample.demoStage,formId:FORM_ID,formTitle:FORM_TITLE,applicant:`${sample.applicant} (Sample)`,email:sample.email,submittedAt:sample.submittedAt,answers:sample.answers,files:{publishedResearch:[{id:fileId,name:sample.fileName,type:'text/plain',size:blob.size}]}}); }
    writeSubmissions(seeded); return seeded;
  };
  window.URCPublicationForm={FORM_ID,FORM_TITLE,CATEGORY:'Publication Award',SUBMISSIONS_KEY,questions,readSubmissions,readAllSubmissions,writeSubmissions,saveSubmission,putFile,getFile,ensureDemoSubmissions,formatAnswer,instituteFor};
})();
