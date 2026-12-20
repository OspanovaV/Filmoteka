import { Notify } from 'notiflix/build/notiflix-notify-aio';

import { supabase, run } from './supabase';
import {
  LIBRARY_CHANGED,
  switchUser,
  forgetUser,
  pullLibrary,
  countDeviceFilms,
  importDeviceFilms,
} from '../library/store';

const ERRORS = {
  invalid_credentials: 'Неправильна пошта або пароль.',
  email_not_confirmed: 'Цей акаунт ще не підтверджено в Supabase.',
  over_request_rate_limit: 'Забагато спроб. Зачекайте кілька хвилин.',
  weak_password: 'Пароль надто простий. Придумайте довший.',
  same_password: 'Новий пароль має відрізнятися від старого.',
};
const DEFAULT_ERROR = 'Не вдалося. Перевірте інтернет і спробуйте ще раз.';

const openEl = document.querySelector('.account-open');
const dialogEl = document.querySelector('.account');
const loginEl = dialogEl.querySelector('.account__login');
const panelEl = dialogEl.querySelector('.account__panel');
const nameEl = dialogEl.querySelector('.account__name');
const passwordEl = dialogEl.querySelector('.account__password');
const importEl = dialogEl.querySelector('.account__import');
const errorEl = dialogEl.querySelector('.account__error');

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

// Блокує кнопку на час запиту й показує помилку у вікні
async function submit(button, action) {
  errorEl.textContent = '';
  button.disabled = true;
  try {
    await action();
  } catch (error) {
    console.error(error);
    errorEl.textContent = ERRORS[error.code] ?? DEFAULT_ERROR;
  } finally {
    button.disabled = false;
  }
}

function onSubmit(form, action) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    // Не шукаємо за type="submit": під час збірки цей атрибут зникає
    submit(form.querySelector('button'), () => action(form.elements));
  });
}

function onClick(selector, action) {
  const button = dialogEl.querySelector(selector);
  button.addEventListener('click', () => submit(button, action));
}

onSubmit(loginEl, async ({ email, password }) => {
  await run(
    supabase.auth.signInWithPassword({ email: email.value.trim(), password: password.value })
  );
  loginEl.reset();
  // Якщо переносити нічого, вікно більше не потрібне
  if (!countDeviceFilms()) dialogEl.close();
});

onSubmit(nameEl, async ({ name }) => {
  const value = name.value.trim();
  if (!value) return;
  await run(supabase.from('profiles').update({ name: value }).eq('id', user.id));
  render(value);
  Notify.success("Ім'я збережено.");
});

onSubmit(passwordEl, async ({ password }) => {
  await run(supabase.auth.updateUser({ password: password.value }));
  passwordEl.reset();
  Notify.success('Пароль змінено.');
});

onClick('.account__import button', async () => {
  await importDeviceFilms();
  renderImport();
  Notify.success('Фільми перенесено до вашої бібліотеки.');
});

onClick('.account__logout', async () => {
  await run(supabase.auth.signOut({ scope: 'local' }));
  dialogEl.close();
});

openEl.addEventListener('click', () => {
  errorEl.textContent = '';
  renderImport();
  dialogEl.showModal();
});
dialogEl.addEventListener('click', ({ target }) => {
  if (target === dialogEl || target.closest('.account__close')) dialogEl.close();
});
document.addEventListener(LIBRARY_CHANGED, renderImport);

supabase.auth.onAuthStateChange(onAuthChange);
