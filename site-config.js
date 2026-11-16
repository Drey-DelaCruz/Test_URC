window.URC_FEATURES = Object.freeze({
  // Pinned applicant portal: show only application choices and My Dashboard.
  // Set this to false to restore the complete public website and all of its pages/sections.
  applicantMinimalPortal: true,

  // Pinned admin redesign: analytics-only overview plus the submission file directory.
  // Set this to false to restore the previous overview and hide the Directory tab.
  adminAnalyticsDirectory: true,

  // Pilot feature: set this to false to remove physical routing from the form and admin dashboard.
  physicalRouting: true,

  // Pinned pilot: set this to false to remove the Publication Award staff workflow without affecting the form.
  publicationAwardWorkflow: true,

  // Pinned director workspace: attention queue, advanced filters, checks, corrections, and reports.
  publicationAdminWorkspace: true,

  // Pinned physical-processing tools: routing sheet, reference label, notes, reminders, archive, and trash.
  publicationDirectorTools: true,

  // Pinned fictional dataset used to demonstrate queues, filters, duplicates, and reporting.
  publicationSampleDataset: true,

  // Pinned layout preview for both application forms. Set false to restore the original question layout.
  minimalFormLayout: true,

  // Pinned consent behavior for both forms. Set false to show the original full questionnaire.
  formConsentGate: true,

  // Pinned Publication Award Institute "Others" fields, including co-authors.
  publicationOtherInstitutes: true,

  // Pinned Publication Award "Others" fields for the primary author's status and department.
  publicationOtherAuthorDetails: true,

  // Pinned "Others" fields for long multiple-choice lists in each internal form.
  publicationOtherLongChoices: true,
  conferenceOtherLongChoices: true,

  // Pinned print pilot: append every uploaded PDF page to the Publication Award packet.
  publicationFullPrintPacket: true,
  // Pinned FEU print layout. Set false to restore the simple summary design.
  publicationFormalPrintTheme: true,

  // Pinned fictional applicant with a complete 16-page research attachment.
  publicationResearchSample: true
});
