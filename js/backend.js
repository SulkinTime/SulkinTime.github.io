// The ONLY file that talks to the backend. To swap Supabase for something else, rewrite this file.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const configured = !SUPABASE_URL.startsWith('PASTE');
const db = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

// Supabase logins need an email, but Sulka Hub uses usernames. Each username maps to a fake address.
const toEmail = (u) => `${u.trim().toLowerCase()}@users.sulkahub.test`;

export function checkUsername(u) {
  return /^[A-Za-z0-9_]{3,20}$/.test(u.trim()) ? null : 'Username must be 3-20 letters, numbers or underscores.';
}
export function checkPassword(p) {
  return /^\d{4,}$/.test(p) ? null : 'Password must be numbers only, at least 4 digits.';
}
// Supabase refuses very short passwords, so a fixed suffix is added before sending.
// The player's own digits are still the only secret; Supabase hashes the result on the server.
const pad = (p) => p + '-sulkahub';

function need() {
  if (!configured) throw new Error('The backend is not set up yet. Fill in js/config.js (see SETUP.md).');
}
function friendly(err) {
  const m = (err.message || '').toLowerCase();
  if (m.includes('already registered') || m.includes('duplicate') || m.includes('database error')) return 'That username is taken.';
  if (m.includes('invalid login')) return 'Wrong username or password.';
  if (m.includes('rate limit')) return 'Too many attempts. Wait a minute and try again.';
  return err.message || 'Something went wrong. Try again.';
}

export async function register(username, password) {
  need();
  const { data, error } = await db.auth.signUp({
    email: toEmail(username), password: pad(password), options: { data: { username: username.trim() } },
  });
  if (error) throw new Error(friendly(error));
  if (!data.session) throw new Error('Email confirmation is still on in Supabase. Turn it off (see SETUP.md).');
}
export async function login(username, password) {
  need();
  const { error } = await db.auth.signInWithPassword({ email: toEmail(username), password: pad(password) });
  if (error) throw new Error(friendly(error));
}
export async function logout() { need(); await db.auth.signOut(); }

// Returns one of: { loggedOut: true } | { profile } | { error } (error = logged in but profile unreadable)
export async function getAccount() {
  if (!configured) return { loggedOut: true };
  const { data: { session }, error: se } = await db.auth.getSession();
  if (se) return { error: se.message };
  if (!session) return { loggedOut: true };
  const { data, error } = await db.from('profiles')
    .select('username, role, trusted, keys, account_number').eq('id', session.user.id).maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: 'You are logged in, but no profile row exists for this account.' };
  return { profile: data };
}
