CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id AND role = _role
    )
    AND (
      _user_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.user_roles me
        WHERE me.user_id = auth.uid() AND me.role IN ('admin', 'teacher')
      )
    )
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id AND role IN ('admin', 'teacher')
    )
    AND (
      _user_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.user_roles me
        WHERE me.user_id = auth.uid() AND me.role IN ('admin', 'teacher')
      )
    )
$$;

ALTER FUNCTION public.normalize_answer(text) SET search_path = public, pg_temp;

DROP POLICY IF EXISTS "public grades" ON public.grades;
CREATE POLICY "public grades" ON public.grades
  FOR SELECT TO anon USING (is_published);
DROP POLICY IF EXISTS "published grades and staff grades" ON public.grades;
CREATE POLICY "published grades and staff grades" ON public.grades
  FOR SELECT TO authenticated USING (is_published OR public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "public terms" ON public.academic_terms;
CREATE POLICY "public terms" ON public.academic_terms
  FOR SELECT TO anon USING (is_published);
DROP POLICY IF EXISTS "published terms and staff terms" ON public.academic_terms;
CREATE POLICY "published terms and staff terms" ON public.academic_terms
  FOR SELECT TO authenticated USING (is_published OR public.is_staff(auth.uid()));

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.my_grade() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_grade() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.can_view_term(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_term(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.can_view_unit(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_unit(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.can_view_lesson(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_lesson(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.can_view_assessment(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_assessment(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.grade_answer(uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grade_answer(uuid, numeric) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.get_assessment_questions(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_assessment_questions(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.get_attempt_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_review(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.guard_profile_update() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_profile_update() TO authenticated, service_role;
