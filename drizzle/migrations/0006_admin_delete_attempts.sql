-- 0006: allow admins to delete an attempt so a student can retake an exam.
-- The app path is /admin/results -> open an attempt -> حذف المحاولة.
-- Answers cascade from the attempt row (attempt_answers.attempt_id references
-- assessment_attempts(id) on delete cascade), so one policy on the attempt is enough.

grant delete on public.assessment_attempts to authenticated;
grant delete on public.attempt_answers to authenticated;

drop policy if exists "admins delete attempts" on public.assessment_attempts;
create policy "admins delete attempts" on public.assessment_attempts
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "admins delete attempt answers" on public.attempt_answers;
create policy "admins delete attempt answers" on public.attempt_answers
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));
