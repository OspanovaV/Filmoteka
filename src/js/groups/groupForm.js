import setupDialog from '../dialog';
import { getUserId } from '../library/store';
import { createGroup, renameGroup, deleteGroup, addMember, removeMember } from './groupsApi';

const dialogEl = document.querySelector('.group-form');
const formEl = dialogEl.querySelector('form');
const peopleEl = dialogEl.querySelector('.group-form__people');
const dialog = setupDialog(dialogEl);

let group = null;
let onSaved = null;

// Без group відкриває форму нової групи. onSaved отримує id групи, яку слід показати
export function openGroupForm({ people, group: current, onSaved: callback }) {
  group = current ? { ...current } : null;
  onSaved = callback;
  const isCreator = !group || group.created_by === getUserId();

  dialogEl.querySelector('.dialog__title').textContent = group ? 'Змінити групу' : 'Нова група';
  formEl.querySelector('button').textContent = group ? 'Зберегти' : 'Створити';
  formEl.elements.name.value = group?.name ?? '';
  renderPeople(people.filter(({ id }) => id !== getUserId()), isCreator);
  dialogEl.querySelector('.group-form__leave').classList.toggle('hide', !group);
  dialogEl.querySelector('.group-form__delete').classList.toggle('hide', !group || !isCreator);
  dialog.open();
}

function renderPeople(people, isCreator) {
  peopleEl.replaceChildren(
    ...people.map(({ id, name }) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.value = id;
      input.checked = Boolean(group?.memberIds.includes(id));
      // Прибирати інших може лише той, хто створив групу
      input.disabled = input.checked && !isCreator;
      label.append(input, name);
      return label;
    })
  );
  dialogEl.querySelector('.group-form__nobody').classList.toggle('hide', people.length > 0);
}

dialog.onSubmit(formEl, async ({ name }) => {
  const value = name.value.trim();
  if (!value) return;

  if (!group) {
    // Якщо далі станеться збій, повторне натискання доповнить цю групу, а не створить другу
    const id = await createGroup(value);
    group = { id, name: value, created_by: getUserId(), memberIds: [getUserId()] };
  } else if (value !== group.name) {
    await renameGroup(group.id, value);
    group.name = value;
  }

  for (const { value: id, checked } of peopleEl.querySelectorAll('input')) {
    const isMember = group.memberIds.includes(id);
    if (checked && !isMember) {
      await addMember(group.id, id);
      group.memberIds = [...group.memberIds, id];
    } else if (!checked && isMember) {
      await removeMember(group.id, id);
      group.memberIds = group.memberIds.filter(memberId => memberId !== id);
    }
  }
  dialog.close();
  onSaved(group.id);
});

dialog.onClick('.group-form__leave', async () => {
  if (!confirm(`Вийти з групи «${group.name}»? Якщо в ній нікого не лишиться, її буде видалено.`)) {
    return;
  }
  await removeMember(group.id, getUserId());
  dialog.close();
  onSaved(null);
});

dialog.onClick('.group-form__delete', async () => {
  if (!confirm(`Видалити групу «${group.name}» з усіма рекомендаціями? Повернути їх не вийде.`)) {
    return;
  }
  await deleteGroup(group.id);
  dialog.close();
  onSaved(null);
});
