import { Notify } from 'notiflix/build/notiflix-notify-aio';

export default function notifyError(error) {
  console.error(error);
  Notify.failure('Не вдалося завантажити дані. Перевірте інтернет і спробуйте ще раз.');
}
