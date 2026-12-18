import { getAccount, logout } from './backend.js';
const box = document.getElementById('account');
const a = await getAccount();
if (!a.loggedOut) {
  box.innerHTML = '';
  const link = document.createElement('a');
  link.href = '/account/';
  link.textContent = a.profile ? `${a.profile.username}: ${a.profile.keys} Keys` : 'Account (problem)';
  const out = document.createElement('button');
  out.className = 'linkbtn'; out.textContent = 'Log out';
  out.onclick = async () => { await logout(); location.href = '/'; };
  box.append(link, out);
  const cta = document.getElementById('cta');
  if (cta) cta.hidden = true;
}
