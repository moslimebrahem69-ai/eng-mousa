create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('admin','teacher','student');

-- grades
create table public.grades (
  id smallint primary key,
  slug text unique not null,
  name text not null,
  stage text not null check (stage in ('primary','preparatory')),
  description text,
  sort_order int not null default 0,
  is_published boolean not null default true
);
grant select on public.grades to anon, authenticated;
grant all on public.grades to service_role;
grant insert, update, delete on public.grades to authenticated;
alter table public.grades enable row level security;

create table public.academic_terms (
  id uuid primary key default gen_random_uuid(),
  grade_id smallint not null references public.grades(id) on delete cascade,
  term_number smallint not null check (term_number in (1,2)),
  name text not null,
  sort_order int not null default 0,
  is_published boolean not null default true,
  unique (grade_id, term_number)
);
grant select on public.academic_terms to anon, authenticated;
grant insert, update, delete on public.academic_terms to authenticated;
grant all on public.academic_terms to service_role;
alter table public.academic_terms enable row level security;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  username text not null unique,
  grade_id smallint references public.grades(id),
  group_name text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','teacher'))
$$;

create or replace function public.admin_exists()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where role = 'admin')
$$;
grant execute on function public.admin_exists() to anon, authenticated;

create or replace function public.my_grade()
returns smallint language sql stable security definer set search_path = public as $$
  select grade_id from public.profiles where id = auth.uid() and status = 'active'
$$;

create policy "own profile or staff" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff(auth.uid()));
create policy "staff update profiles" on public.profiles for update to authenticated
  using (public.has_role(auth.uid(),'admin') or (public.is_staff(auth.uid()) and not public.is_staff(id)))
  with check (public.has_role(auth.uid(),'admin') or (public.is_staff(auth.uid()) and not public.is_staff(id)));
create policy "own roles or staff" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_staff(auth.uid()));

create policy "public grades" on public.grades for select to anon, authenticated using (is_published or public.is_staff(auth.uid()));
create policy "admin manage grades" on public.grades for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "public terms" on public.academic_terms for select to anon, authenticated using (is_published or public.is_staff(auth.uid()));
create policy "staff manage terms" on public.academic_terms for all to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- units / lessons
create table public.units (
  id uuid primary key default gen_random_uuid(),
  term_id uuid not null references public.academic_terms(id) on delete cascade,
  title text not null,
  description text,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  title text not null,
  description text,
  objectives text,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  title text not null,
  description text,
  file_path text not null,
  mime_type text not null default 'application/pdf',
  file_size bigint not null default 0,
  resource_type text not null default 'pdf',
  allow_download boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.units, public.lessons, public.learning_resources to authenticated;
grant all on public.units, public.lessons, public.learning_resources to service_role;
alter table public.units enable row level security;
alter table public.lessons enable row level security;
alter table public.learning_resources enable row level security;

create or replace function public.can_view_term(_term uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_staff(auth.uid()) or exists (
    select 1 from public.academic_terms t join public.grades g on g.id = t.grade_id
    where t.id = _term and t.is_published and g.is_published and t.grade_id = public.my_grade())
$$;
create or replace function public.can_view_unit(_unit uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_staff(auth.uid()) or exists (
    select 1 from public.units u where u.id = _unit and u.is_published and public.can_view_term(u.term_id))
$$;
create or replace function public.can_view_lesson(_lesson uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_staff(auth.uid()) or exists (
    select 1 from public.lessons l where l.id = _lesson and l.is_published and public.can_view_unit(l.unit_id))
$$;

create policy "view units" on public.units for select to authenticated using (public.can_view_unit(id));
create policy "staff units" on public.units for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "view lessons" on public.lessons for select to authenticated using (public.can_view_lesson(id));
create policy "staff lessons" on public.lessons for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "view resources" on public.learning_resources for select to authenticated
  using (public.is_staff(auth.uid()) or (is_published and public.can_view_lesson(lesson_id)));
create policy "staff resources" on public.learning_resources for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- assessments
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  grade_id smallint not null references public.grades(id),
  term_id uuid references public.academic_terms(id) on delete cascade,
  unit_id uuid references public.units(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  assessment_type text not null default 'lesson' check (assessment_type in ('lesson','unit','term','exam')),
  title text not null,
  instructions text,
  time_limit_minutes int,
  passing_score int not null default 50,
  max_attempts int not null default 3,
  show_results text not null default 'immediate' check (show_results in ('immediate','after_grading','hidden')),
  show_explanations boolean not null default true,
  is_published boolean not null default false,
  available_from timestamptz,
  available_until timestamptz,
  created_at timestamptz not null default now()
);
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  question_type text not null check (question_type in ('mcq','true_false','short_answer','essay')),
  question_text text not null,
  options jsonb not null default '[]'::jsonb,
  correct_answer text,
  max_marks numeric not null default 1,
  sort_order int not null default 0,
  explanation text
);
grant select, insert, update, delete on public.assessments, public.questions to authenticated;
grant all on public.assessments, public.questions to service_role;
alter table public.assessments enable row level security;
alter table public.questions enable row level security;

create or replace function public.can_view_assessment(_a uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_staff(auth.uid()) or exists (
    select 1 from public.assessments a where a.id = _a and a.is_published and a.grade_id = public.my_grade()
      and (a.lesson_id is null or public.can_view_lesson(a.lesson_id))
      and (a.unit_id is null or public.can_view_unit(a.unit_id))
      and (a.term_id is null or public.can_view_term(a.term_id)))
$$;
create policy "view assessments" on public.assessments for select to authenticated using (public.can_view_assessment(id));
create policy "staff assessments" on public.assessments for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
-- questions (with answers) are staff-only; students use get_assessment_questions()
create policy "staff questions" on public.questions for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric,
  max_score numeric,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','expired')),
  grading_status text not null default 'pending' check (grading_status in ('pending','auto_graded','needs_review','graded'))
);
create table public.attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.assessment_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  response text,
  awarded_marks numeric,
  grading_status text not null default 'pending' check (grading_status in ('pending','auto_graded','needs_review','graded')),
  unique (attempt_id, question_id)
);
grant select on public.assessment_attempts, public.attempt_answers to authenticated;
grant update on public.assessment_attempts, public.attempt_answers to authenticated;
grant all on public.assessment_attempts, public.attempt_answers to service_role;
alter table public.assessment_attempts enable row level security;
alter table public.attempt_answers enable row level security;
create policy "own or staff attempts" on public.assessment_attempts for select to authenticated
  using (student_id = auth.uid() or public.is_staff(auth.uid()));
create policy "staff grade attempts" on public.assessment_attempts for update to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "own or staff answers" on public.attempt_answers for select to authenticated
  using (public.is_staff(auth.uid()) or exists (select 1 from public.assessment_attempts t where t.id = attempt_id and t.student_id = auth.uid()));
create policy "staff grade answers" on public.attempt_answers for update to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create table public.student_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress','completed')),
  last_activity_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (student_id, lesson_id)
);
grant select, insert, update on public.student_progress to authenticated;
grant all on public.student_progress to service_role;
alter table public.student_progress enable row level security;
create policy "own or staff progress" on public.student_progress for select to authenticated
  using (student_id = auth.uid() or public.is_staff(auth.uid()));
create policy "insert own progress" on public.student_progress for insert to authenticated
  with check (student_id = auth.uid() and public.can_view_lesson(lesson_id));
create policy "update own progress" on public.student_progress for update to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid());

create table public.access_codes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  code_hash text not null unique,
  code_hint text not null,
  expires_at timestamptz,
  redeemed_at timestamptz,
  last_used_at timestamptz,
  use_count int not null default 0,
  revoked boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now()
);
grant select, update on public.access_codes to authenticated;
grant all on public.access_codes to service_role;
alter table public.access_codes enable row level security;
create policy "staff view codes" on public.access_codes for select to authenticated using (public.is_staff(auth.uid()));
create policy "staff revoke codes" on public.access_codes for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  grade_id smallint references public.grades(id) on delete cascade,
  is_published boolean not null default true,
  visible_from timestamptz,
  visible_until timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.announcements to authenticated;
grant all on public.announcements to service_role;
alter table public.announcements enable row level security;
create policy "view announcements" on public.announcements for select to authenticated using (
  public.is_staff(auth.uid()) or (is_published and (grade_id is null or grade_id = public.my_grade())
    and (visible_from is null or visible_from <= now()) and (visible_until is null or visible_until >= now())));
create policy "staff announcements" on public.announcements for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- updated_at
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_profiles before update on public.profiles for each row execute function public.touch_updated_at();
create trigger t_lessons before update on public.lessons for each row execute function public.touch_updated_at();

-- students may not change their own grade/status/username
create or replace function public.guard_profile_update() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff(auth.uid()) and auth.uid() is not null then
    if new.grade_id is distinct from old.grade_id or new.status is distinct from old.status or new.username is distinct from old.username then
      raise exception 'not allowed';
    end if;
  end if;
  return new;
end $$;
create trigger t_guard_profile before update on public.profiles for each row execute function public.guard_profile_update();
create policy "students update own name" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- student-safe question list
create or replace function public.get_assessment_questions(_assessment uuid)
returns table (id uuid, question_type text, question_text text, options jsonb, max_marks numeric, sort_order int)
language sql stable security definer set search_path = public as $$
  select q.id, q.question_type, q.question_text, q.options, q.max_marks, q.sort_order
  from public.questions q
  where q.assessment_id = _assessment and public.can_view_assessment(_assessment)
  order by q.sort_order, q.id
$$;

-- start attempt (enforces limits, resumes in-progress)
create or replace function public.start_attempt(_assessment uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare a public.assessments; existing uuid; used int; new_id uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not public.can_view_assessment(_assessment) then raise exception 'غير مسموح بالوصول لهذا الاختبار'; end if;
  select * into a from public.assessments where id = _assessment;
  if a.available_from is not null and now() < a.available_from then raise exception 'الاختبار لم يبدأ بعد'; end if;
  if a.available_until is not null and now() > a.available_until then raise exception 'انتهى موعد الاختبار'; end if;
  -- expire stale timed attempts
  update public.assessment_attempts set status = 'expired', submitted_at = now()
    where student_id = auth.uid() and assessment_id = _assessment and status = 'in_progress'
      and a.time_limit_minutes is not null and started_at + make_interval(mins => a.time_limit_minutes + 1) < now();
  select id into existing from public.assessment_attempts
    where student_id = auth.uid() and assessment_id = _assessment and status = 'in_progress' limit 1;
  if existing is not null then return existing; end if;
  select count(*) into used from public.assessment_attempts where student_id = auth.uid() and assessment_id = _assessment;
  if a.max_attempts is not null and used >= a.max_attempts then raise exception 'استنفدت عدد المحاولات المسموح بها'; end if;
  insert into public.assessment_attempts (student_id, assessment_id) values (auth.uid(), _assessment) returning id into new_id;
  return new_id;
end $$;

-- save one answer
create or replace function public.save_answer(_attempt uuid, _question uuid, _response text)
returns void language plpgsql security definer set search_path = public as $$
declare t public.assessment_attempts; lim int;
begin
  select * into t from public.assessment_attempts where id = _attempt and student_id = auth.uid();
  if t.id is null or t.status <> 'in_progress' then raise exception 'المحاولة غير متاحة'; end if;
  select time_limit_minutes into lim from public.assessments where id = t.assessment_id;
  if lim is not null and t.started_at + make_interval(mins => lim + 1) < now() then raise exception 'انتهى الوقت'; end if;
  if not exists (select 1 from public.questions where id = _question and assessment_id = t.assessment_id) then raise exception 'سؤال غير صحيح'; end if;
  insert into public.attempt_answers (attempt_id, question_id, response) values (_attempt, _question, _response)
    on conflict (attempt_id, question_id) do update set response = excluded.response;
end $$;

-- submit & auto grade
create or replace function public.normalize_answer(_s text) returns text language sql immutable as $$
  select lower(regexp_replace(trim(coalesce(_s,'')), '\s+', ' ', 'g'))
$$;

create or replace function public.submit_attempt(_attempt uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare t public.assessment_attempts; lim int; total numeric; awarded numeric; pending int;
begin
  select * into t from public.assessment_attempts where id = _attempt and student_id = auth.uid() for update;
  if t.id is null then raise exception 'المحاولة غير موجودة'; end if;
  if t.status <> 'in_progress' then return t.id; end if; -- idempotent
  insert into public.attempt_answers (attempt_id, question_id, response)
    select _attempt, q.id, null from public.questions q where q.assessment_id = t.assessment_id
    on conflict do nothing;
  update public.attempt_answers aa set
    awarded_marks = case
      when q.question_type in ('mcq','true_false','short_answer') and q.correct_answer is not null then
        case when public.normalize_answer(aa.response) = public.normalize_answer(q.correct_answer) then q.max_marks else 0 end
      when q.question_type = 'essay' and (aa.response is null or trim(aa.response) = '') then 0
      else null end,
    grading_status = case
      when q.question_type = 'essay' and aa.response is not null and trim(aa.response) <> '' then 'needs_review'
      when q.question_type = 'short_answer' and q.correct_answer is null then 'needs_review'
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

-- staff manual grading
create or replace function public.grade_answer(_answer uuid, _marks numeric)
returns void language plpgsql security definer set search_path = public as $$
declare att uuid; mx numeric; pending int;
begin
  if not public.is_staff(auth.uid()) then raise exception 'forbidden'; end if;
  select aa.attempt_id, q.max_marks into att, mx from public.attempt_answers aa join public.questions q on q.id = aa.question_id where aa.id = _answer;
  if _marks < 0 or _marks > mx then raise exception 'الدرجة خارج النطاق'; end if;
  update public.attempt_answers set awarded_marks = _marks, grading_status = 'graded' where id = _answer;
  select count(*) into pending from public.attempt_answers where attempt_id = att and grading_status = 'needs_review';
  update public.assessment_attempts set score = (select coalesce(sum(awarded_marks),0) from public.attempt_answers where attempt_id = att),
    grading_status = case when pending > 0 then 'needs_review' else 'graded' end where id = att;
end $$;

-- review: student sees answers (with key) only after submit and if allowed
create or replace function public.get_attempt_review(_attempt uuid)
returns table (question_id uuid, question_text text, question_type text, options jsonb, response text, awarded_marks numeric, max_marks numeric, correct_answer text, explanation text, grading_status text)
language sql stable security definer set search_path = public as $$
  select q.id, q.question_text, q.question_type, q.options, aa.response, aa.awarded_marks, q.max_marks,
    case when a.show_explanations then q.correct_answer end,
    case when a.show_explanations then q.explanation end, aa.grading_status
  from public.assessment_attempts t
  join public.assessments a on a.id = t.assessment_id
  join public.questions q on q.assessment_id = a.id
  left join public.attempt_answers aa on aa.attempt_id = t.id and aa.question_id = q.id
  where t.id = _attempt and t.status <> 'in_progress'
    and (public.is_staff(auth.uid()) or (t.student_id = auth.uid() and a.show_results <> 'hidden'
         and (a.show_results = 'immediate' or t.grading_status in ('auto_graded','graded'))))
  order by q.sort_order, q.id
$$;

revoke execute on function public.get_assessment_questions(uuid), public.start_attempt(uuid), public.save_answer(uuid,uuid,text), public.submit_attempt(uuid), public.grade_answer(uuid,numeric), public.get_attempt_review(uuid) from anon, public;
grant execute on function public.get_assessment_questions(uuid), public.start_attempt(uuid), public.save_answer(uuid,uuid,text), public.submit_attempt(uuid), public.grade_answer(uuid,numeric), public.get_attempt_review(uuid) to authenticated;

-- seed grades & terms (structure only, no curriculum content)
insert into public.grades (id, slug, name, stage, description, sort_order) values
 (4,'primary-4','الصف الرابع الابتدائي','primary','أول خطوة في عالم الكمبيوتر بطريقة ممتعة وسهلة.',1),
 (5,'primary-5','الصف الخامس الابتدائي','primary','نكمّل رحلة الاكتشاف ونتعرف على أدوات جديدة.',2),
 (6,'primary-6','الصف السادس الابتدائي','primary','نجهّز نفسنا لمرحلة جديدة بمهارات أقوى.',3),
 (7,'prep-1','الصف الأول الإعدادي','preparatory','بداية المرحلة الإعدادية بفهم أعمق للتكنولوجيا.',4),
 (8,'prep-2','الصف الثاني الإعدادي','preparatory','نطوّر مهاراتنا ونطبّق اللي اتعلمناه.',5),
 (9,'prep-3','الصف الثالث الإعدادي','preparatory','نراجع ونتقن ونستعد بثقة.',6);
insert into public.academic_terms (grade_id, term_number, name, sort_order)
select g.id, n, case n when 1 then 'الترم الأول' else 'الترم الثاني' end, n from public.grades g cross join (values (1),(2)) v(n);
