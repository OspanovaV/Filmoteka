-- Запит, яким .github/workflows/keep-alive.yml не дає безкоштовній базі заснути.
-- Виконати один раз: Supabase → SQL Editor. Повертає лише поточний час, без даних родини.

create or replace function public.keep_alive() returns timestamptz
language sql stable set search_path = '' as $$
  select now();
$$;

revoke execute on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon;
