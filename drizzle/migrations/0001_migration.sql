create policy "staff upload resources" on storage.objects for insert to authenticated
  with check (bucket_id = 'resources' and public.is_staff(auth.uid()));
create policy "staff update resources" on storage.objects for update to authenticated
  using (bucket_id = 'resources' and public.is_staff(auth.uid()));
create policy "staff delete resources" on storage.objects for delete to authenticated
  using (bucket_id = 'resources' and public.is_staff(auth.uid()));
create policy "read permitted resources" on storage.objects for select to authenticated
  using (bucket_id = 'resources' and (public.is_staff(auth.uid()) or exists (
    select 1 from public.learning_resources r where r.file_path = storage.objects.name and r.is_published and public.can_view_lesson(r.lesson_id))));
