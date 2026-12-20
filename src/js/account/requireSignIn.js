import { isSignedIn } from '../library/store';

// Для дій, неможливих без акаунта: замість них відкриває вікно входу
export default function requireSignIn() {
  if (isSignedIn()) return true;
  document.querySelector('.account-open').click();
  return false;
}
