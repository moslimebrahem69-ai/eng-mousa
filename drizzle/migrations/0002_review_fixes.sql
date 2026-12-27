-- 0002: إصلاحات بعد مراجعة الكود. تنفّذ مرة واحدة في Supabase -> SQL Editor.
-- آمنة لو اتنفذت مرتين (add column if exists / create or replace).

-- 1) أعمدة الهاتف اللي صفحة التسجيل الذاتي بتكتبها
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists parent_phone text;

-- 2) تطبيع الإجابة النصية: نشيل التشكيل والتطويل، نوحّد الهمزات والتاء المربوطة والياء،
--    ونشيل علامات الترقيم. ده اللي بيخلي "الجهاز." تساوي "الجهاز".
create or replace function public.normalize_answer(_s text) returns text
language sql immutable as $$
  select btrim(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(lower(coalesce(_s, '')), '[ًٌٍَُِّْـ]', '', 'g'),
            '[أإآ]', 'ا', 'g'),
          'ة', 'ه', 'g'),
        'ى', 'ي', 'g'),
      '[^a-z0-9ء-ي ]', '', 'g')
  )
$$;

-- 3) تصحيح الإجابة القصيرة: يقبل أكتر من إجابة في correct_answer مفصولة بـ |
--    ولو الإجابة مش مطابقة، بيتحول لتصحيح يدوي بدل ما ياخد صفر.
create or replace function public.submit_attempt(_attempt uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare t public.assessment_attempts; total numeric; awarded numeric; pending int;
begin
  select * into t from public.assessment_attempts where id = _attempt and student_id = auth.uid() for update;
  if t.id is null then raise exception 'المحاولة غير موجودة'; end if;
  if t.status <> 'in_progress' then return t.id; end if;
  insert into public.attempt_answers (attempt_id, question_id, response)
    select _attempt, q.id, null from public.questions q where q.assessment_id = t.assessment_id
    on conflict do nothing;
  update public.attempt_answers aa set
    awarded_marks = case
      when q.question_type in ('mcq','true_false') and q.correct_answer is not null then
        case when public.normalize_answer(aa.response) = public.normalize_answer(q.correct_answer)
             then q.max_marks else 0 end
      when q.question_type = 'short_answer' and q.correct_answer is not null
           and coalesce(btrim(aa.response), '') <> ''
           and public.normalize_answer(aa.response) in (
             select public.normalize_answer(part)
             from unnest(string_to_array(q.correct_answer, '|')) as part)
        then q.max_marks
      when q.question_type = 'essay' and (aa.response is null or btrim(aa.response) = '') then 0
      else null end,
    grading_status = case
      when q.question_type = 'short_answer' then
        case when q.correct_answer is not null
              and coalesce(btrim(aa.response), '') <> ''
              and public.normalize_answer(aa.response) in (
                select public.normalize_answer(part)
                from unnest(string_to_array(q.correct_answer, '|')) as part)
             then 'auto_graded' else 'needs_review' end
      when q.question_type = 'essay' and aa.response is not null and btrim(aa.response) <> '' then 'needs_review'
      else 'auto_graded' end
  from public.questions q where q.id = aa.question_id and aa.attempt_id = _attempt;
  select coalesce(sum(max_marks),0) into total from public.questions where assessment_id = t.assessment_id;
  select coalesce(sum(awarded_marks),0), count(*) filter (where grading_status = 'needs_review')
    into awarded, pending from public.attempt_answers where attempt_id = _attempt;
  update public.assessment_attempts set status = 'submitted', submitted_at = now(), score = awarded, max_score = total,
    grading_status = case when pending > 0 then 'needs_review' else 'auto_graded' end
  where id = _attempt;
  return _attempt;
end $$;

grant execute on function public.submit_attempt(uuid) to authenticated;
