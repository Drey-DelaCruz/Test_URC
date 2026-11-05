const ACCOUNTS_KEY = 'urcAccounts';
const SESSION_KEY = 'urcSession';
const message = document.getElementById('auth-message');
const isFeuEmail = email => /^[^\s@]+@feu\.edu\.ph$/i.test(String(email || '').trim());

const readAccounts = () => {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]'); }
  catch { return []; }
};
const writeAccounts = accounts => localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
const bytesToBase64 = bytes => btoa(String.fromCharCode(...bytes));
const base64ToBytes = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));

async function hashPassword(password, salt) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name:'PBKDF2', salt, iterations:120000, hash:'SHA-256' }, material, 256);
  return bytesToBase64(new Uint8Array(bits));
}

const showMessage = (text, success = false) => {
  message.textContent = text;
  message.classList.toggle('success', success);
};

const safeDestination = () => {
  const requested = new URLSearchParams(location.search).get('next') || 'index.html';
  return /^(index|news|admin|opportunities|dashboard|repository|people|conference-subsidy)\.html(?:[?#].*)?$/.test(requested) ? requested : 'index.html';
};

const beginSession = (account, remember = false) => {
  const duration = remember ? 30 * 24 * 60 * 60 * 1000 : 8 * 60 * 60 * 1000;
  localStorage.setItem(SESSION_KEY, JSON.stringify({ name:account.name, email:account.email, role:account.role || 'researcher', expiresAt:Date.now() + duration }));
  location.replace(safeDestination());
};

document.querySelectorAll('[data-auth-tab]').forEach(button => button.addEventListener('click', () => {
  const target = button.dataset.authTab;
  document.querySelectorAll('[data-auth-tab]').forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('[data-auth-panel]').forEach(panel => panel.hidden = panel.dataset.authPanel !== target);
  document.getElementById('form-title').textContent = target === 'signin' ? 'Welcome back.' : 'Join the FEU portal.';
  showMessage('');
}));

document.getElementById('signup-form').addEventListener('submit', async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  const email = values.email.trim().toLowerCase();
  if (!isFeuEmail(email)) return showMessage('Registration is limited to email addresses ending exactly in @feu.edu.ph.');
  if (values.password.length < 8) return showMessage('Use a password with at least 8 characters.');
  if (values.password !== values.confirm) return showMessage('The two passwords do not match.');
  const accounts = readAccounts();
  if (accounts.some(account => account.email === email)) return showMessage('An account already exists for this FEU email. Please sign in instead.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const account = { name:values.name.trim(), email, role:'researcher', salt:bytesToBase64(salt), passwordHash:await hashPassword(values.password, salt), createdAt:new Date().toISOString() };
  accounts.push(account);
  writeAccounts(accounts);
  showMessage('Account created. Opening the FEU portal…', true);
  setTimeout(() => beginSession(account), 500);
});

document.getElementById('signin-form').addEventListener('submit', async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  const email = values.email.trim().toLowerCase();
  if (!isFeuEmail(email)) return showMessage('Only @feu.edu.ph accounts can access this portal.');
  const account = readAccounts().find(item => item.email === email);
  if (!account) return showMessage('No local account was found. Choose Create account first.');
  const candidate = await hashPassword(values.password, base64ToBytes(account.salt));
  if (candidate !== account.passwordHash) return showMessage('Incorrect password. Please try again.');
  showMessage('Signed in successfully. Opening the FEU portal…', true);
  setTimeout(() => beginSession(account, Boolean(values.remember)), 350);
});

document.getElementById('forgot-button').addEventListener('click', () => showMessage('Password recovery needs the production email-verification service. For this prototype, create another local test account.'));

try {
  const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  if (session && isFeuEmail(session.email) && Number(session.expiresAt) > Date.now()) location.replace(safeDestination());
} catch { localStorage.removeItem(SESSION_KEY); }
