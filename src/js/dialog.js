const ERRORS = {
  invalid_credentials: 'Неправильна пошта або пароль.',
  email_not_confirmed: 'Цей акаунт ще не підтверджено в Supabase.',
  over_request_rate_limit: 'Забагато спроб. Зачекайте кілька хвилин.',
  weak_password: 'Пароль надто простий. Придумайте довший.',
  same_password: 'Новий пароль має відрізнятися від старого.',
  23505: 'Це вже порадили в цій групі.',
};
const DEFAULT_ERROR = 'Не вдалося. Перевірте інтернет і спробуйте ще раз.';

// Спільна поведінка вікон: закриття, помилки й захист від подвійного натискання
export default function setupDialog(dialogEl) {
  const errorEl = dialogEl.querySelector('.dialog__error');

  dialogEl.addEventListener('click', ({ target }) => {
    if (target === dialogEl || target.closest('.dialog__close')) dialogEl.close();
  });
  // Esc має закрити лише це вікно, а не вікно фільму під ним
  dialogEl.addEventListener('keydown', e => {
    if (e.key === 'Escape') e.stopPropagation();
  });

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

  return {
    open() {
      errorEl.textContent = '';
      dialogEl.showModal();
    },
    close: () => dialogEl.close(),
    run: submit,
    onSubmit(form, action) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        // Не шукаємо за type="submit": під час збірки цей атрибут зникає
        submit(form.querySelector('button'), () => action(form.elements));
      });
    },
    onClick(selector, action) {
      const button = dialogEl.querySelector(selector);
      button.addEventListener('click', () => submit(button, action));
    },
  };
}
