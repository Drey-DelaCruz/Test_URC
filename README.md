# FEU University Research Center (URC) Portal — Test_URC

A front-end-only prototype of the Far Eastern University University Research Center website. It combines a public-facing landing page, a researcher portal (opportunities, repository, people, news, personal dashboard), two internal application forms (Conference Subsidy and Publication Award), and an admin area ("URC Studio") for reviewing submissions, routing applications, running the Publication Award review workflow, and editing site content.

There is **no backend**. Everything (accounts, sessions, form submissions, uploaded files, admin decisions, CMS edits) is stored in the browser using `localStorage` and `IndexedDB`. Nothing is sent to a server, and no email is sent.

---

## Table of contents

1. [What you need to run it](#1-what-you-need-to-run-it)
2. [Quick start](#2-quick-start)
3. [Project structure](#3-project-structure)
4. [Feature flags (`site-config.js`)](#4-feature-flags-site-configjs)
5. [Signing in (`login.html`, `login.js`, `auth-guard.js`)](#5-signing-in)
6. [Public site and researcher portal](#6-public-site-and-researcher-portal)
7. [Application forms](#7-application-forms)
8. [Admin area (`admin.html`)](#8-admin-area-adminhtml)
9. [Publication Award workflow](#9-publication-award-workflow)
10. [Reviewer dashboard](#10-reviewer-dashboard)
11. [Applicant tracker](#11-applicant-tracker)
12. [Data stored in the browser](#12-data-stored-in-the-browser)
13. [Typical walkthrough](#13-typical-walkthrough)
14. [Known limitations and things to be aware of](#14-known-limitations-and-things-to-be-aware-of)

---

## 1. What you need to run it

| Requirement | Details |
| --- | --- |
| Browser | A current Chrome, Edge, Firefox, or Safari. It must support `localStorage`, `IndexedDB`, the `<dialog>` element, and the Web Crypto API (`crypto.subtle`). |
| Server | Not required by the code, but **serving the folder through a local web server is recommended** (see below). Opening files directly with `file://` can behave differently per browser (storage isolation, secure-context rules). |
| Internet | Optional. Used only for Google Fonts (DM Sans, Manrope), which fall back to system fonts if offline, and for a few external links (Microsoft Forms, Facebook, Google Drive). |
| Build tools | None. No npm, no bundler, no dependencies to install. |
| Bundled library | `assets/vendor/pdf-lib.min.js` (pdf-lib, MIT license) is already included. It is used to merge uploaded PDFs into the printable Publication Award packet. |
| Accounts | You create a local test account yourself. The email **must end in `@feu.edu.ph`** (it is not verified, so any made-up address such as `test.user@feu.edu.ph` works). |

## 2. Quick start

From inside the project folder, start any static server. Examples:

```bash
# Python 3
python -m http.server 8000

# or Node
npx serve .
```

Then open `http://localhost:8000/login.html`.

1. Click **Create account**, enter a name, an `@feu.edu.ph` email, and a password of at least 8 characters.
2. You are signed in automatically and redirected to the portal.
3. Open `http://localhost:8000/admin.html` to see the admin area.

> **Use the same address every time** (e.g. always `localhost:8000`). Browser storage is tied to the origin (protocol + host + port). A different port or opening via `file://` shows an empty, separate dataset and you would need to create the account again.

## 3. Project structure

```
Test_URC/
├── index.html                  Landing page (support options, FAQ, news, contact)
├── login.html / .css / .js     Sign-in and account creation
├── auth-guard.js               Redirects to login if there is no valid session; adds the log-out chip
├── auth-widget.css             Style of the signed-in chip
├── site-config.js              Feature flags (see section 4)
├── public-mode.js              Adds the "applicant-minimal-portal" class when that flag is on
│
├── dashboard.html              "My dashboard" (saved opportunities, recent items, announcements)
├── opportunities.html          Opportunities list, filters, deadline calendar
├── repository.html             Searchable research repository (sample records)
├── people.html                 URC team directory
├── news.html / .css / .js      News stories with topic filters
├── portal-data.js              Seed content + localStorage data layer (window.URCData)
├── portal.js                   Renders portal pages + search / notifications / accessibility tools
├── portal.css                  Portal styling
├── styles.css                  Landing-page and news styling
├── script.js                   Landing-page interactions
├── cms.js                      In-page text/image editing used by the admin Site editor
│
├── conference-subsidy.html / .css / .js    Conference Subsidy application form
├── conference-form-data.js     Its questions, storage, file handling, demo submissions
├── publication-award.html / .css / .js     Publication Award application form
├── publication-form-data.js    Its questions, storage, file handling, demo submissions
├── form-consent.css / .js      Consent gate shared by both forms
├── form-question-layout.css / .js   Compact layout for choice questions (both forms)
│
├── print-application.html / .css / .js     Printable Conference Subsidy packet
├── physical-routing.css / .js              Physical (paper) routing tracker for Conference Subsidy
│
├── publication-tracker.html / .css / .js   Applicant's "My applications" tracker
├── publication-tracker-links.js            Adds "Track my application" links
├── publication-workflow.css / .js          Publication Award staff workflow (admin + reviewer dashboard)
├── publication-admin.css / .js             Publication Award responses in the admin "Form responses" tab
├── publication-print-packet.js             Builds the full printable PDF packet
├── publication-award.css
├── reviewer-dashboard.html                 Reviewer view of the workflow
│
├── admin.html / .css / .js                 URC Studio admin area
│
└── assets/
    ├── news-*.jpg, research-hero.png       Images for the news page / landing page
    ├── sample-research-study-16-pages.pdf  Fictional 16-page research PDF
    ├── sample-research-16-pages.js         Same PDF embedded as base64 (window.URCSampleResearch16)
    └── vendor/pdf-lib.min.js, pdf-lib.LICENSE.md
```

## 4. Feature flags (`site-config.js`)

`site-config.js` defines `window.URC_FEATURES`. Set a flag to `false` to turn a feature off. It is loaded by most pages.

| Flag | Default | Effect |
| --- | --- | --- |
| `applicantMinimalPortal` | `true` | Applicant-focused view. On the landing page only the **support options** section is shown, and the navigation shows only **My dashboard**. Portal pages also hide every nav link except My dashboard. Set `false` to restore the full website (hero, impact numbers, about, process, resources, news, FAQ, contact, full navigation). |
| `physicalRouting` | `true` | Enables the physical-routing steps after a Conference Subsidy submission, the print packet, and the admin **Physical routing** tab. |
| `publicationAwardWorkflow` | `true` | Enables the Publication Award staff workflow, reviewer dashboard, and applicant tracker. |
| `publicationAdminWorkspace` | `true` | Director workspace in the workflow: attention queue, advanced filters, document checks, corrections, CSV report. |
| `publicationDirectorTools` | `true` | Routing sheet, reference label, private notes, reviewer reminders, archive, and trash. |
| `publicationSampleDataset` | `true` | Seeds a fictional set of Publication Award applications so queues, filters, and reports have data. |
| `minimalFormLayout` | `true` | Compact layout for choice questions on both forms. |
| `formConsentGate` | `true` | The questionnaire stays hidden until the applicant agrees to the guidelines and privacy notice. |
| `publicationOtherInstitutes` | `true` | Adds an "Others" option (with a specify field) for institute questions. |
| `publicationOtherAuthorDetails` | `true` | Adds "Others" for the primary author's status and department. |
| `publicationOtherLongChoices` / `conferenceOtherLongChoices` | `true` | Adds "Others" to every choice question with 6 or more options. |
| `publicationFullPrintPacket` | `true` | The print button becomes **Print complete PDF packet**, appending every page of the uploaded PDFs. |
| `publicationFormalPrintTheme` | `true` | FEU-styled header on the printed summary. `false` restores a simple design. |
| `publicationResearchSample` | `true` | Shows the button that creates a sample applicant with a 16-page PDF. |

## 5. Signing in

**Files:** `login.html`, `login.js`, `auth-guard.js`

### How it works
- Every page loads `auth-guard.js` first. If there is no valid session in `localStorage` (`urcSession`) it redirects to `login.html?next=<current page>`.
- A session is valid only if the email ends in `@feu.edu.ph` **and** it has not expired.
- Accounts are stored in `localStorage` (`urcAccounts`). Passwords are not stored in plain text: they are hashed with PBKDF2 (SHA-256, 120,000 iterations, random 16-byte salt) using the browser's Web Crypto API.

### Buttons and controls on the login page
| Control | What it does |
| --- | --- |
| **Sign in** tab / **Create account** tab | Switches between the two forms and updates the heading. |
| **Sign in securely** | Validates the `@feu.edu.ph` domain, finds the local account, compares password hashes, then starts a session. Shows a message if the account is missing or the password is wrong. |
| **Keep me signed in** (checkbox) | Session lasts **30 days** instead of the default **8 hours**. |
| **Forgot password?** | Only shows a message: recovery needs a production email service. For the prototype, create another account. |
| **Create FEU account** | Checks the domain, password length (8+), matching confirmation, and that the email is not already registered. Creates the account and signs in. |
| Confirmation checkbox | Required; confirms the email is the user's institutional address. |

After login the user is sent to the `next` page if it is on the allowed list (`index`, `news`, `admin`, `opportunities`, `dashboard`, `repository`, `people`, `conference-subsidy`), otherwise to `index.html`.

### Signed-in chip
After login, a small chip with the user's initials, name, email, and a **Log out** button appears (inside the top bar on admin and form pages, floating on other pages). **Log out** removes the session and returns to the login page. The chip is hidden inside the admin Site editor preview (`?adminPreview`).

## 6. Public site and researcher portal

### Landing page (`index.html`)
Scripts: `script.js`, `portal.js`, `cms.js`, `portal-data.js`.

- **Support filter buttons** (All support / For faculty / For students / For presentations) show or hide the support cards and display a small toast with the number of options shown.
- **Support cards**:
  - *Research Assistance Grant* → external Microsoft Forms link (new tab).
  - *Publication Award* → `publication-award.html`.
  - *Thesis & Dissertation Grant* → external Microsoft Forms link (new tab).
  - *Conference Subsidy* → `conference-subsidy.html`.
- **My dashboard** button in the header → `dashboard.html`.
- Mobile **menu toggle** (☰) opens/closes the navigation; pressing **Esc** closes it.
- Other effects: sections fade in on scroll, the navigation highlights the current section, impact numbers count up once, FAQ items open one at a time, and the footer year updates automatically.
- With `applicantMinimalPortal: true` (default), the hero, impact strip, about, process, resources, news, FAQ, and contact sections are hidden. They are still in the HTML and return when the flag is `false`.

### Opportunities (`opportunities.html`)
- **Search box**, **Audience** dropdown, and **Type** dropdown filter the opportunity cards live. Choosing an audience also includes items marked "Everyone".
- Each card shows its type, a "days left" (or "Closed") badge (red when 21 days or fewer remain), the deadline, and:
  - **☆ / ★** save toggle: adds or removes the opportunity from *My dashboard*.
  - **View**: opens the application link and records the item in "Recently viewed".
- **Deadline calendar**: a month grid highlighting deadline days, plus an **Upcoming deadlines** list (first five by date). **Add to calendar** downloads an `.ics` file for that deadline.

### Repository (`repository.html`)
- Search box plus **Year** and **Department** dropdowns filter sample publication records.
- **↗** button on a card marks it as recently viewed (the button turns into ✓).

### People (`people.html`)
Shows URC team cards (initials, role, area of responsibility, email link) and a contact panel for SB318, FEU Manila.

### News (`news.html`, `news.js`)
- **Topic filter buttons** (All stories, Opportunities, Training, Research, Partnerships, Recognition) show or hide story cards; an empty-state message appears if nothing matches.
- Story cards link to the URC and FEU Facebook posts. Announcements created in the admin Content manager also appear on this page.

### My dashboard (`dashboard.html`)
Shows counts of saved opportunities, deadlines within 30 days, and current announcements, plus the saved list, recently viewed items, and announcements. If the Publication Award workflow is enabled, a **Track my Publication Award applications →** link is added.

### Utility buttons on portal pages (added by `portal.js`)
Three round buttons appear at the edge of the screen:
- **⌕ Search**: opens a site-wide search across opportunities, publications, people, and announcements (also **Ctrl/⌘ + K**).
- **♢ Notifications**: lists announcements; unread ones are highlighted and counted in a badge. Clicking one marks it read.
- **Aa Accessibility**: *Increase text size*, *High contrast*, *Reduce motion*, *Reset display*. The choice is remembered.

Press **Esc** or **×** to close any panel.

### Content source
Portal content (opportunities, announcements, publications, people) comes from seed data in `portal-data.js`, overlaid with anything saved from the admin **Content manager** (`urcPortalContent`). Opportunity records for the two internal forms are always forced to point at their internal pages.

## 7. Application forms

Both forms are rendered from a question list (`conference-form-data.js`, `publication-form-data.js`), so changing the question arrays changes the form.

### Common behavior
- **Consent gate**: first the guidelines and privacy notice are shown. The rest of the questionnaire stays hidden and disabled until the applicant picks the "agree" option on both consent questions. Choosing another answer keeps it hidden and shows a message.
- **Progress card**: shows the percentage of required fields completed.
- **Required fields** are validated on submit; incomplete cards are highlighted and the page scrolls to the first problem.
- **Choice questions**: radio buttons, or a dropdown when there are more than 7 options. Long lists get an **Others** option that reveals a "please specify" field.
- **File uploads** support click-to-choose or drag-and-drop, with a size check per question. File bytes are saved in IndexedDB, so very large files depend on available browser storage.
- The applicant's name is pre-filled from the signed-in session, and the submission email is the signed-in email.
- A reference number is generated, the submission is stored, and an entry is added to the admin approval queue with status **Pending**.

### Conference Subsidy (`conference-subsidy.html`)
- 22 questions in sections: Before you begin, Applicant information, Previous subsidy, Institutional affiliation, Conference information, Supporting documents.
- Documents: acceptance letter and research abstract (required), proof of publication (optional, needed for previous grantees).
- Reference format: `CONF-<year>-<6 digits>`.
- **Submit application** shows a confirmation dialog containing the reference number and, with `physicalRouting` on, a **Pilot · physical routing** guide (print the packet, attach documents, hand it to the department) and a **Print or save application packet** link to `print-application.html?id=<reference>`.
- **Create another** resets the form for a new application.
- **Print packet** (`print-application.html`): shows the answers, an attachment checklist (which uploads were provided), and a physical approval route (Department → Institute reviewer → Dean → URC) with signature lines. **Print / Save as PDF** opens the browser's print dialog. The packet only opens in the same browser where the application was submitted.

### Publication Award (`publication-award.html`)
- 74 numbered questions: author information, up to 8 co-author groups (each appears only when "Add a Co-Author?" is answered *Yes* for the previous one), additional co-authors, publication details (citation, type, index, DOI, SDG, etc.), funding and collaboration, and supporting documents.
- Documents: published research (required, up to 10 files, `.doc/.docx/.pdf`) and a student consent form (optional, 10 MB).
- Reference format starts with `PUB-`.
- The submission is added to the Publication Award workflow at the **Department Chair review** stage.
- **Correction mode**: if staff return an application, the applicant opens it from the tracker (`publication-award.html?edit=<reference>`). The button becomes **Resubmit corrections**, a banner shows staff feedback, existing files are kept unless replaced, and the previous version is kept as a revision. Only the applicant who owns a *returned* application can edit it.
- If saving fails partway, the form restores the previous storage state so data is not left half-written.

## 8. Admin area (`admin.html`)

Opened at `admin.html` (URC Studio). It requires a signed-in `@feu.edu.ph` session like any other page. See [limitations](#14-known-limitations-and-things-to-be-aware-of) about access control.

You can deep-link to a tab with `admin.html?view=<tab>` (for example `?view=publication-workflow`).

### Top bar
| Button | What it does |
| --- | --- |
| **↻** | Reloads the Site editor preview. |
| **Export content** | Downloads `urc-website-content.json` with the current Site editor text/image edits. |
| **View site ↗** | Opens `index.html` in a new tab. |
| **Publish changes →** | Publishes the Site editor draft so the public landing page shows it (in this browser). A confirmation dialog appears. |

### Tabs
| Tab | Purpose |
| --- | --- |
| **Overview** | Metric cards (total submissions, awaiting decision, approved, submitted today), a bar chart by category, a status donut, recent submissions, and **Internal form insights**: choose Conference Subsidy or Publication Award, click **Show statistics** to see a stacked bar for every multiple-choice question, and open the detailed responses. |
| **Approvals** | Table of submissions with a status filter. Use the decision buttons in each row to mark a submission approved or rejected. The pending count appears on the tab. |
| **Form responses** | Switch between **Conference Subsidy** and **Publication Award**. Pick a question to chart its answer distribution, see the response table, and click **View/response** to open the full answers dialog. Uploaded files can be downloaded from the dialog. |
| **Physical routing** (when `physicalRouting` is on) | One row per Conference Subsidy application with a dropdown for the latest known location of the paper packet (11 stages from "Online application submitted" to "Completed"). Each change is saved with a timestamp and history. |
| **Award workflow** (when `publicationAwardWorkflow` is on) | The Publication Award review pipeline (see section 9). |
| **Site editor** | Visual editing of the landing page. |
| **Content manager** | Edit portal records. |

Admin data starts with **12 fictional sample submissions** for the approvals queue, and 3 sample Conference Subsidy responses (with small placeholder files). Real submissions from the forms are added on top.

### Site editor
- The landing page is loaded in an iframe (`index.html?adminPreview=1`); `cms.js` makes headings, paragraphs, and similar text editable in place.
- Left panel: section shortcuts (Home hero, Research support, About, Journey, Resources, News, Contact) scroll the preview; **Image slots** (Hero background, About image) accept a click-to-upload or drag-and-drop image (max 5 MB).
- Center toolbar: **desktop / tablet / mobile** preview sizes.
- Right panel (**Inspector**): shows the selected text in a textarea so it can be edited there.
- Edits are saved automatically as a **draft** (`urcCmsDraft`); **Publish changes** copies it to `urcCmsPublished`. **Reset all website changes** clears both after confirmation.
- Edits apply to `index.html` only (the only page that loads `cms.js`).

### Content manager
- **Content collection** dropdown: opportunities & deadlines, news & announcements, repository records, and people.
- Select a record from the list, edit its fields, and click **Save record**. **New** creates a record, **Delete record** removes it (with confirmation).
- Saved to `urcPortalContent`; refresh the public portal page to see changes.

## 9. Publication Award workflow

Located in the admin **Award workflow** tab (`publication-workflow.js`).

### Stages
1. **Department Chair review** → *Endorse to Dean* or *Send correction request*
2. **Dean endorsement** → *Endorse to URC* or *Send correction request*
3. **URC document check** → verify documents, then *Assign reviewers* (or send a correction request)
4. **Reviewer evaluation** → three reviewers vote Approve or Reject
5. **Approved** or **Rejected** (final)

A returned application goes to **Returned for correction**, and after the applicant resubmits it goes back to the stage it came from (or to the Chair again if the institute changed).

### Rules built into the code
- New applications are routed automatically to the Chair of the applicant's institute and given a **3-day** due date. Returned applications get **5 days**. Reviewer assignment defaults to **5 days** and can be changed.
- **Document checklist**: each uploaded requirement must be marked verified (or not applicable) before reviewers can be assigned.
- **Majority decision**: two matching votes finalize the result. If the first two votes are split, the system records "Reviewer 3 required".
- **Vote privacy**: a reviewer who has not voted yet cannot see other reviewers' votes or the outcome.
- **Duplicate detection** flags applications with the same DOI or the same normalized full citation.
- The final decision updates the status in the admin **Approvals** queue.

### Workspace controls
- **Preview staff role** dropdown (URC staff/Director, Department Chair, Institute Dean, Reviewer 1–3, Faculty applicant). This changes the view and which buttons appear; it is a demonstration switch, not real permissions.
- **Needs attention** cards (director workspace): Ready for director, Overdue, Due soon, Possible duplicates, Document issues, Returned. Clicking a card filters the table.
- Filters: status filter, search, institute, year, status, reviewer, **Clear filters**; special views **Archive** and **Trash**.
- **Export CSV report**: downloads reference, applicant, institute, department, dates, status, reviewers, votes, and document issues.
- Each row has an **Open** button that opens the application dialog with summary, answers, files (download buttons), document-check dropdowns, correction panel (choose questions/documents and write an instruction), and history.

### Director tools (`publicationDirectorTools`)
Inside the application dialog (URC role): **Print complete PDF packet**, a **routing sheet** with a reference barcode label, private director notes (with an option to include them in the packet), **Record reviewer reminder** (logged only; no email is sent), **Archive record** / **Restore from archive**, and **Move to Trash** / **Restore record**.

### Printing the complete packet
**Print complete PDF packet** uses `publication-print-packet.js` and pdf-lib: it draws a formatted summary (answers, review info, history), then appends every page of the uploaded PDFs (images are included as a page; other file types are listed and must be printed separately).

## 10. Reviewer dashboard

`reviewer-dashboard.html` is the same workflow engine in a reviewer-only view. Open `reviewer-dashboard.html?reviewer=1` (or `2`, `3`) to preview each reviewer, or pick one from the dropdown.

- Filters: **My pending reviews**, **My completed reviews**, **All my assignments**.
- Reviewers only see applications assigned to them while they are under evaluation or finished.
- Opening an application lets the reviewer read answers and files, enter a comment, and submit an **Approve / Reject** decision.
- If the Publication Award workflow is disabled in `site-config.js`, this page shows "Reviewer dashboard unavailable".
- **Back to Award workflow** returns to the admin tab.

## 11. Applicant tracker

`publication-tracker.html` ("My applications") shows the signed-in user's Publication Award applications (matched by email):
- A progress bar through Submitted → Chair → Dean → URC → Reviewers → Final decision, with public history (individual reviewer votes are hidden).
- A filter for all, returned, and completed applications.
- Staff feedback on returned applications and an **edit/resubmit** link that opens the form in correction mode.
- File downloads limited to the user's own applications.
- **Sample buttons** for demos: **Create sample application** (a fictional application returned by the Dean, to practice correcting and resubmitting) and **Create 16-page sample applicant** (a fictional application with a full 16-page PDF, ready for the complete-packet print test).

## 12. Data stored in the browser

| Storage key / database | Contents |
| --- | --- |
| `urcAccounts` | Registered accounts (name, email, salt, password hash, role label). |
| `urcSession` | Current session (name, email, role label, expiry). |
| `urcPortalContent` | Content-manager edits to opportunities, announcements, publications, people. |
| `urcSavedOpportunities`, `urcRecentItems`, `urcReadNotices`, `urcAccessibility` | Per-browser dashboard and display preferences. |
| `urcCmsDraft`, `urcCmsPublished` | Site editor drafts and published landing-page edits. |
| `urcAdminSubmissions` | Admin approval queue / overview data. |
| `urcConferenceSubmissionsV1` | Conference Subsidy submissions. |
| `urcPhysicalRoutingV1` | Physical routing stages and history. |
| `urcPublicationSubmissionsV1` | Publication Award submissions. |
| `urcPublicationWorkflowV1` | Publication Award workflow records (stages, votes, notes, checks). |
| IndexedDB `urcConferenceFiles` | Conference uploads (file bytes). |
| IndexedDB `urcPublicationFiles` | Publication Award uploads (file bytes). |

To start fresh, clear the site data for the origin in the browser's developer tools (Application / Storage tab).

## 13. Typical walkthrough

1. Serve the folder and open `login.html`; create an `@feu.edu.ph` account.
2. On the landing page, pick **Publication Award** → **Start application**, agree to the consent options, fill in the form, upload a PDF, and submit.
3. Open **Track my application** to see it at *Department Chair review*.
4. Go to `admin.html` → **Award workflow**. Set *Preview staff role* to **Department Chair** → open the application → **Endorse to Dean**. Repeat as **Institute Dean** → **Endorse to URC**.
5. As **URC staff / Director**: open the application, mark every document check as verified, name three reviewers, and click **Assign reviewers**.
6. Open `reviewer-dashboard.html?reviewer=1`, `?reviewer=2`, and `?reviewer=3` and submit votes. Two matching votes finalize the result.
7. Back in the admin Overview and Approvals tabs, the status is updated. Use **Print complete PDF packet** or **Export CSV report** as needed.
8. Try **Send correction request** at any stage, then resubmit from the tracker as the applicant.

## 14. Known limitations and things to be aware of

- **Prototype only.** All data lives in one browser. Clearing site data, switching browser, or switching origin (different port or `file://`) loses or hides it. Submissions and uploaded files cannot be shared between users or computers.
- **Client-side security only.** The sign-in check, the `@feu.edu.ph` rule, and the admin pages can all be bypassed by anyone with access to the files or browser tools. The **role** stored in an account is always `researcher`, and nothing checks it: **any signed-in `@feu.edu.ph` account can open `admin.html`**, and the workflow's role dropdown is a demo switch, not real access control. A production version needs a server for authentication, authorization, and storage.
- **No email verification or delivery.** "Forgot password", reviewer reminders, and application confirmations do not send email.
- **Uploaded files depend on browser storage space.** The forms advertise limits up to 1 GB per file, but the real limit is whatever the browser allows in IndexedDB.
- **Print packets and application files open only in the browser that holds the data.** The conference print page shows "Application not found" if the reference belongs to another browser.
- **Redirect allow-list.** After login, `?next=` only honors a short list of pages (see section 5); pages such as `publication-award.html`, `publication-tracker.html`, `reviewer-dashboard.html`, and `print-application.html` fall back to `index.html` if reached through a login redirect.
- **Site editor scope.** Only the landing page (`index.html`) applies published text/image edits. The exported JSON file has no import feature in this code.
- **Fictional demo data.** Names, applications, reviewers, and the sample research PDF are fictional. They are seeded automatically in the admin area and can be disabled with `publicationSampleDataset: false` (Publication Award) or by clearing storage.
- **External links.** The Research Assistance Grant and Thesis & Dissertation Grant applications open Microsoft Forms pages, and the news cards link to Facebook, so those need an internet connection and are outside this project.
- **Not run in a browser while writing this document.** This README was produced by reading the HTML, CSS, and JavaScript. Behavior described as "default" or "when the flag is on" follows the code; anything involving real servers, email, or browser-specific storage quirks was not tested.
- The folder is also a Git repository (a `.git` directory with a `main` branch and an `origin` remote), so changes can be tracked with normal Git commands.
