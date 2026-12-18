import { getProfile, logout } from './backend.js';
const box = document.getElementById('account');
const profile = await getProfile().catch(() => null);
if (profile) {
  box.innerHTML = '';
  const who = document.createElement('span');
  who.textContent = `${profile.username}: ${profile.keys} Keys`;
  const out = document.createElement('button');
  out.className = 'linkbtn'; out.textContent = 'Log out';
  out.onclick = async () => { await logout(); location.href = '/'; };
  box.append(who, out);
  const cta = document.getElementById('cta');
  if (cta) cta.hidden = true;
}
