// Кнопка ✕ у полі пошуку. За замовчуванням видно її, коли в полі щось є
export default function setupSearchClear(
  input,
  { onClear = () => {}, isVisible = () => Boolean(input.value) } = {}
) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'search-clear hide';
  button.setAttribute('aria-label', 'Очистити пошук');
  button.textContent = '×';
  input.after(button);

  const render = () => button.classList.toggle('hide', !isVisible());
  input.addEventListener('input', render);

  button.addEventListener('click', () => {
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
    onClear();
    render();
  });
  render();
  return render;
}
