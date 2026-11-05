(() => {
  const FORM_ID = 'conference-subsidy-2026';
  const SUBMISSIONS_KEY = 'urcConferenceSubmissionsV1';
  const DB_NAME = 'urcConferenceFiles';
  const STORE_NAME = 'files';

  const questions = [
    { id:'agreement', number:1, section:'Before you begin', label:'Agreement Statement', type:'choice', required:true, options:['Yes, I have read and understood the guidelines above. I agree to comply with the conference grant requirements, including the submission of all required documents and the Post-Conference Report following the conference.','No, I do not agree.'] },
    { id:'privacyConsent', number:2, section:'Before you begin', label:'Acknowledgement and Consent', type:'choice', required:true, help:'Have you read, understood, and agreed to the instructions and Privacy Notice to proceed with your application?', options:['Yes, I understood and would like to proceed with the application.','No, I do not understand the policies and agreements and do not wish to proceed at this time.'] },
    { id:'applicationYear', number:3, section:'Applicant information', label:'Year of Application', type:'choice', required:true, options:['2026','2027','2028','2029','2030','2031','2032','2033','2034','2035','2036'] },
    { id:'semester', number:4, section:'Applicant information', label:'Semester Applied', type:'choice', required:true, help:'0 - Midyear, 1 - First Semester, 2 - Second Semester', options:['0 - Midyear','1 - First Semester','2 - Second Semester'] },
    { id:'fullName', number:5, section:'Applicant information', label:'Full Name of Applicant', type:'text', required:true, help:'Surname, First Name M.I.' },
    { id:'sex', number:6, section:'Applicant information', label:"Applicant's Sex", type:'choice', required:true, options:['Male','Female','Prefer not to say'] },
    { id:'ageRange', number:7, section:'Applicant information', label:'Age Range of the Researcher', type:'choice', required:true, options:['Under 25','25-34 years old','35-44 years old','45-54 years old','55-64 years old','65 and above'] },
    { id:'previouslyApplied', number:8, section:'Previous subsidy', label:'Have you previously applied for a Conference Subsidy?', type:'choice', required:true, options:['Yes','No'] },
    { id:'previouslyApproved', number:9, section:'Previous subsidy', label:'Has your application been approved?', type:'choice', required:true, options:['Yes','No'] },
    { id:'previousResearch', number:10, section:'Previous subsidy', label:'What is the title of the research you presented and the name of the conference?', type:'textarea', required:true, help:'Example: “Title of the Research” - Name of Conference. Enter N/A if this does not apply.' },
    { id:'published', number:11, section:'Previous subsidy', label:'Have you already published the research you presented?', type:'choice', required:true, help:'Applicants whose previous conference subsidy grant did not lead to a publication are not eligible for a subsequent grant application.', options:['Yes','No','Not applicable'] },
    { id:'publicationProof', number:12, section:'Previous subsidy', label:'Please upload your proof of publication.', type:'file', required:false, help:'Required when a previous subsidized presentation has been published.', maxSize:10 * 1024 * 1024, sizeLabel:'10 MB' },
    { id:'institute', number:13, section:'Institutional affiliation', label:'Institute', type:'choice', required:true, options:['IABF','IARFA','IAS','IE','IHSN','ITHM','IL','Others'], other:{ id:'instituteOther', label:'Please specify your institute', placeholder:'Enter the full name of your institute' } },
    { id:'department', number:14, section:'Institutional affiliation', label:'Department', type:'choice', required:true, options:['Accountancy','Architecture','Biology (UGS)','Biology (GS)','Business Administration','Business Economics and HROD','Communication (UGS)','Communication (GS)','Education (UGS)','Education (GS)','Fine Arts','Hospitality Management (UGS)','Hospitality Management (GS)','Interdisciplinary Studies','International Studies','Internal Auditing','Language and Literature','Mathematics','Masters in Business Administration','Medical Technology','Nursing (UGS)','Nursing (GS)','Nutrition and Dietetics','Pharmacy','Political Science','Psychology (UGS)','Psychology (GS)','Tourism Management','Wellness and Recreation','Others'], other:{ id:'departmentOther', label:'Please specify your department', placeholder:'Enter the full name of your department' } },
    { id:'employmentStatus', number:15, section:'Institutional affiliation', label:'Employment Status', type:'choice', required:true, options:['RFT','LFT'] },
    { id:'conferenceName', number:16, section:'Conference information', label:'Name of Conference', type:'text', required:true, help:'Do not abbreviate the name of the conference.' },
    { id:'conferenceType', number:17, section:'Conference information', label:'Type of Conference', type:'choice', required:true, options:['Local','International'] },
    { id:'conferenceVenue', number:18, section:'Conference information', label:'Venue of Conference', type:'textarea', required:true, help:'For local, specify exact venue, city/municipality, and province. For international, specify exact venue, city, and country.' },
    { id:'inclusiveDates', number:19, section:'Conference information', label:'Inclusive Dates', type:'text', required:true, help:'Example: July 26-28, 2023' },
    { id:'workTitle', number:20, section:'Conference information', label:'Title of work to be presented', type:'textarea', required:true },
    { id:'acceptanceLetter', number:21, section:'Supporting documents', label:'Upload your Acceptance Letter', type:'file', required:true, maxSize:1024 * 1024 * 1024, sizeLabel:'1 GB' },
    { id:'researchAbstract', number:22, section:'Supporting documents', label:'Upload your Research Abstract', type:'file', required:true, maxSize:1024 * 1024 * 1024, sizeLabel:'1 GB' }
  ];

  if (window.URC_FEATURES?.conferenceOtherLongChoices) {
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

  const readSubmissions = () => {
    try { return JSON.parse(localStorage.getItem(SUBMISSIONS_KEY) || '[]'); }
    catch { return []; }
  };
  const writeSubmissions = submissions => localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(submissions));

  const openDatabase = () => new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME, { keyPath:'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  const putFile = async record => {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put(record);
      transaction.oncomplete = () => { database.close(); resolve(record); };
      transaction.onerror = () => { database.close(); reject(transaction.error); };
    });
  };

  const getFile = async id => {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id);
      request.onsuccess = () => { database.close(); resolve(request.result || null); };
      request.onerror = () => { database.close(); reject(request.error); };
    });
  };

  const saveSubmission = submission => {
    const submissions = readSubmissions().filter(item => item.id !== submission.id);
    submissions.unshift(submission);
    writeSubmissions(submissions);
    return submission;
  };

  const sampleAnswers = [
    {
      id:'CONF-2026-0042', applicant:'Dr. Angela Tan', email:'angela.tan@feu.edu.ph', submittedAt:'2026-10-13T08:35:00.000Z',
      answers:{agreement:questions[0].options[0],privacyConsent:questions[1].options[0],applicationYear:'2026',semester:'1 - First Semester',fullName:'Tan, Angela R.',sex:'Female',ageRange:'35-44 years old',previouslyApplied:'Yes',previouslyApproved:'Yes',previousResearch:'“Designing Inclusive Learning Spaces” - Asia-Pacific Education Research Conference',published:'Yes',institute:'IE',department:'Education (GS)',employmentStatus:'RFT',conferenceName:'International Conference on Educational Innovation 2026',conferenceType:'International',conferenceVenue:'National University of Singapore, Singapore',inclusiveDates:'November 18-20, 2026',workTitle:'Human-Centered Learning Analytics for Inclusive Classrooms'},
      fileNames:{publicationProof:'tan-publication-proof.txt',acceptanceLetter:'tan-acceptance-letter.txt',researchAbstract:'tan-research-abstract.txt'}
    },
    {
      id:'CONF-2026-0041', applicant:'Prof. Rafael Garcia', email:'rafael.garcia@feu.edu.ph', submittedAt:'2026-10-12T04:10:00.000Z',
      answers:{agreement:questions[0].options[0],privacyConsent:questions[1].options[0],applicationYear:'2026',semester:'1 - First Semester',fullName:'Garcia, Rafael M.',sex:'Male',ageRange:'25-34 years old',previouslyApplied:'No',previouslyApproved:'No',previousResearch:'N/A',published:'Not applicable',institute:'IAS',department:'Psychology (UGS)',employmentStatus:'LFT',conferenceName:'Philippine Social Science Research Congress',conferenceType:'Local',conferenceVenue:'SMX Convention Center, Pasay City, Metro Manila',inclusiveDates:'December 4-6, 2026',workTitle:'Digital Well-being and Campus Belonging among Filipino University Students'},
      fileNames:{acceptanceLetter:'garcia-acceptance-letter.txt',researchAbstract:'garcia-research-abstract.txt'}
    },
    {
      id:'CONF-2026-0040', applicant:'Dr. Bianca Cruz', email:'bianca.cruz@feu.edu.ph', submittedAt:'2026-10-10T06:45:00.000Z',
      answers:{agreement:questions[0].options[0],privacyConsent:questions[1].options[0],applicationYear:'2026',semester:'1 - First Semester',fullName:'Cruz, Bianca L.',sex:'Female',ageRange:'45-54 years old',previouslyApplied:'Yes',previouslyApproved:'Yes',previousResearch:'“Sustainable Service Design” - ASEAN Hospitality Research Forum',published:'Yes',institute:'ITHM',department:'Hospitality Management (GS)',employmentStatus:'RFT',conferenceName:'Global Sustainable Tourism Conference',conferenceType:'International',conferenceVenue:'Kyoto International Conference Center, Kyoto, Japan',inclusiveDates:'January 21-23, 2027',workTitle:'Regenerative Hospitality Practices in Urban Destinations'},
      fileNames:{publicationProof:'cruz-publication-proof.txt',acceptanceLetter:'cruz-acceptance-letter.txt',researchAbstract:'cruz-research-abstract.txt'}
    }
  ];

  const ensureDemoSubmissions = async () => {
    const existing = readSubmissions();
    if (existing.length) return existing;
    const seeded = [];
    for (const sample of sampleAnswers) {
      const files = {};
      for (const [questionId, name] of Object.entries(sample.fileNames)) {
        const fileId = `${sample.id}-${questionId}`;
        const blob = new Blob([`URC prototype attachment\nSubmission: ${sample.id}\nApplicant: ${sample.applicant}\nDocument: ${name}\n`], { type:'text/plain' });
        await putFile({ id:fileId, blob, name, type:'text/plain', size:blob.size, uploadedAt:sample.submittedAt });
        files[questionId] = { id:fileId, name, type:'text/plain', size:blob.size };
      }
      seeded.push({ id:sample.id, formId:FORM_ID, formTitle:'Application for Conference Subsidy 2026', applicant:sample.applicant, email:sample.email, submittedAt:sample.submittedAt, answers:sample.answers, files });
    }
    writeSubmissions(seeded);
    return seeded;
  };

  window.URCConferenceForm = { FORM_ID, SUBMISSIONS_KEY, questions, readSubmissions, writeSubmissions, saveSubmission, putFile, getFile, ensureDemoSubmissions };
})();
