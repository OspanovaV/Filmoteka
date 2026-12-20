import { createClient } from '@supabase/supabase-js';

const URL = 'https://ydkxwofzzsnsousnrbuq.supabase.co';
// Публічний ключ для браузера. Дані захищають правила доступу в supabase/schema.sql
const PUBLISHABLE_KEY = 'sb_publishable_H14KTbLHyaY1zmO3B4o0IQ_jrGMvmA8';

export const supabase = createClient(URL, PUBLISHABLE_KEY);

// Бібліотека повертає помилку у відповіді, а не кидає її
export async function run(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}
