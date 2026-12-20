import { Notify } from 'notiflix/build/notiflix-notify-aio';

import setupDialog from '../dialog';
import notifyError from '../notifyError';
import { isSignedIn, notifyChanged } from '../library/store';
import { fetchGroups, recommendFilm } from './groupsApi';

const dialogEl = document.querySelector('.recommend');
const formEl = dialogEl.querySelector('form');
const emptyEl = dialogEl.querySelector('.recommend__empty');
const dialog = setupDialog(dialogEl);

let film = null;

dialog.onSubmit(formEl, async ({ group, note }) => {
  await recommendFilm(group.value, film, note.value.trim());
  dialog.close();
  Notify.success(`Пораджено групі «${group.selectedOptions[0].text}».`, { plainText: true });
  notifyChanged();
});

async function openRecommend(selectedFilm) {
  if (!isSignedIn()) {
    document.querySelector('.account-open').click();
    return;
  }
  const { groups } = await fetchGroups();
  film = selectedFilm;
  formEl.reset();
  const { group: selectEl } = formEl.elements;
  selectEl.length = 0;
  groups.forEach(({ id, name }) => selectEl.add(new Option(name, id)));

  dialogEl.querySelector('.recommend__film').textContent = film.title;
  formEl.classList.toggle('hide', !groups.length);
  emptyEl.classList.toggle('hide', Boolean(groups.length));
  dialog.open();
}

export default function setupRecommendButton(selectedFilm, button) {
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await openRecommend(selectedFilm);
    } catch (error) {
      notifyError(error);
    } finally {
      button.disabled = false;
    }
  });
}
