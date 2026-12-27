create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  grade text not null,
  term text not null,
  file_path text not null,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.books to authenticated;
grant all on public.books to service_role;

alter table public.books enable row level security;

drop policy if exists "staff manage books" on public.books;
create policy "staff manage books"
  on public.books for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

drop policy if exists "students read grade books" on public.books;
create policy "students read grade books"
  on public.books for select to authenticated
  using (exists (
    select 1 from public.profiles p
    join public.grades g on g.id = p.grade_id
    where p.id = auth.uid() and g.name = books.grade
  ));

drop policy if exists "read permitted books files" on storage.objects;
create policy "read permitted books files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'resources'
    and exists (
      select 1 from public.books b
      where b.file_path = objects.name
        and (
          public.is_staff(auth.uid())
          or exists (
            select 1 from public.profiles p
            join public.grades g on g.id = p.grade_id
            where p.id = auth.uid() and g.name = b.grade
          )
        )
    )
  );