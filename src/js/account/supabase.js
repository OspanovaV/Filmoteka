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

const PAGE_SIZE = 500;

// База віддає щонайбільше 1000 рядків за раз, тож довгі списки читаємо частинами
export async function fetchAll(createRequest) {
  const rows = [];
  let page;
  do {
    page = await run(createRequest().range(rows.length, rows.length + PAGE_SIZE - 1));
    rows.push(...page);
  } while (page.length === PAGE_SIZE);
  return rows;
}
