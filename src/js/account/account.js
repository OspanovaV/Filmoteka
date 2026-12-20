import { Notify } from 'notiflix/build/notiflix-notify-aio';

import setupDialog from '../dialog';
import { supabase, run } from './supabase';
import {
  LIBRARY_CHANGED,
  switchUser,
  forgetUser,
  pullLibrary,
  countDeviceFilms,
  importDeviceFilms,
} from '../library/store';

const openEl = document.querySelector('.account-open');
const dialogEl = document.querySelector('.account');
const loginEl = dialogEl.querySelector('.account__login');
const panelEl = dialogEl.querySelector('.account__panel');
const nameEl = dialogEl.querySelector('.account__name');
const passwordEl = dialogEl.querySelector('.account__password');
const importEl = dialogEl.querySelector('.account__import');
const dialog = setupDialog(dialogEl);

let user = null;

function render(name = user?.email) {
  openEl.textContent = user ? name : 'Увійти';
  loginEl.classList.toggle('hide', Boolean(user));
  panelEl.classList.toggle('hide', !user);
  dialogEl.querySelector('.account__email').textContent = user?.email ?? '';
  nameEl.elements.name.value = user ? name : '';
  renderImport();
}

function renderImport() {
  const count = countDeviceFilms();
  importEl.classList.toggle('hide', !count);
  importEl.querySelector('span').textContent = count;
}

async function loadAccount() {
  const { id } = user;
  try {
    const [profile] = await Promise.all([
      run(supabase.from('profiles').select('name').eq('id', id).single()),
      pullLibrary(),
    ]);
    if (user?.id === id) render(profile.name);
  } catch (error) {
    console.error(error);
    Notify.failure('Не вдалося оновити бібліотеку. Показуємо збережену на пристрої.');
  }
}

function onAuthChange(event, session) {
  if (!['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT'].includes(event)) return;

  const previous = user;
  user = session?.user ?? null;
  if (event === 'SIGNED_OUT' && previous) forgetUser(previous.id);
  switchUser(user?.id ?? null);
  if (previous?.id !== user?.id || event === 'INITIAL_SESSION') render();
  // Запити до бази всередині цієї функції заблокували б саму бібліотеку входу
  if (user) setTimeout(loadAccount);
}

dialog.onSubmit(loginEl, async ({ email, password }) => {
  await run(
    supabase.auth.signInWithPassword({ email: email.value.trim(), password: password.value })
  );
  loginEl.reset();
  // Якщо переносити нічого, вікно більше не потрібне
  if (!countDeviceFilms()) dialog.close();
});

dialog.onSubmit(nameEl, async ({ name }) => {
  const value = name.value.trim();
  if (!value) return;
  await run(supabase.from('profiles').update({ name: value }).eq('id', user.id));
  render(value);
  Notify.success("Ім'я збережено.");
});

dialog.onSubmit(passwordEl, async ({ password }) => {
  await run(supabase.auth.updateUser({ password: password.value }));
  passwordEl.reset();
  Notify.success('Пароль змінено.');
});

dialog.onClick('.account__import button', async () => {
  await importDeviceFilms();
  renderImport();
  Notify.success('Фільми перенесено до вашої бібліотеки.');
});

dialog.onClick('.account__logout', async () => {
  await run(supabase.auth.signOut({ scope: 'local' }));
  dialog.close();
});

openEl.addEventListener('click', () => {
  renderImport();
  dialog.open();
});
document.addEventListener(LIBRARY_CHANGED, renderImport);

supabase.auth.onAuthStateChange(onAuthChange);
