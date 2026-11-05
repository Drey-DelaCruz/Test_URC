(() => {
  const SESSION_KEY = 'urcSession';
  const isFeuEmail = email => /^[^\s@]+@feu\.edu\.ph$/i.test(String(email || '').trim());
  let session = null;

  try {
    session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    localStorage.removeItem(SESSION_KEY);
  }

  const valid = session && isFeuEmail(session.email) && Number(session.expiresAt) > Date.now();
  if (!valid) {
    localStorage.removeItem(SESSION_KEY);
    const current = `${location.pathname.split('/').pop() || 'index.html'}${location.search}${location.hash}`;
    location.replace(`login.html?next=${encodeURIComponent(current)}`);
    return;
  }

  window.urcSession = session;
  document.documentElement.classList.add('auth-ready');

  addEventListener('DOMContentLoaded', () => {
    if (new URLSearchParams(location.search).has('adminPreview')) return;
    const chip = document.createElement('aside');
    chip.className = 'urc-session-chip';
    chip.setAttribute('aria-label', 'Signed-in account');
    const initials = String(session.name || session.email).split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
    const avatar = document.createElement('span');
    avatar.className = 'urc-session-avatar';
    avatar.textContent = initials;

    const account = document.createElement('span');
    account.className = 'urc-session-copy';
    const accountName = document.createElement('strong');
    accountName.textContent = session.name || 'FEU user';
    const accountEmail = document.createElement('small');
    accountEmail.textContent = session.email;
    account.append(accountName, accountEmail);

    const logoutButton = document.createElement('button');
    logoutButton.type = 'button';
    logoutButton.setAttribute('aria-label', 'Log out');
    logoutButton.textContent = 'Log out';
    chip.append(avatar, account, logoutButton);

    logoutButton.addEventListener('click', () => {
      localStorage.removeItem(SESSION_KEY);
      location.replace('login.html');
    });
    const adminActions = document.querySelector('.admin-topbar .top-actions');
    const formTopbar = document.querySelector('.form-topbar');
    if (adminActions) {
      chip.classList.add('urc-session-chip--inline');
      adminActions.prepend(chip);
    } else if (formTopbar) {
      chip.classList.add('urc-session-chip--inline', 'urc-session-chip--form');
      formTopbar.insertBefore(chip, formTopbar.querySelector('.back-link'));
    } else {
      document.body.appendChild(chip);
    }
  });
})();
