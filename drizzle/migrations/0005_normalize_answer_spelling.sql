-- تصحيح الإجابات القصيرة كان بيقارن النص حرفيًا، فالطالب اللي يعرف الإجابة
-- بيتحسب غلط لو كتب «احمد» بدل «أحمد» أو «مدرسه» بدل «مدرسة».
-- الدالة دي بتوحّد الشكل قبل المقارنة: الهمزات، والة/اله، والى/الي،
-- والتشكيل والتطويل، والأرقام العربية، والمسافات الزايدة.
-- نفس التوقيع اللي submit_attempt و grade_answer بينادوا بيه، فمفيش تغيير فيهم.

create or replace function public.normalize_answer(_s text) returns text
language sql immutable as $$
  select btrim(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              translate(lower(coalesce(_s, '')),
                '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'),
              '[ًٌٍَُِّْـ]', '', 'g'),
            '[أإآٱ]', 'ا', 'g'),
          'ة', 'ه', 'g'),
        'ى', 'ي', 'g'),
      '[^a-z0-9ء-ي ]', '', 'g'),
    '\s+', ' ', 'g')
$$;

comment on function public.normalize_answer(text) is
  'شكل موحّد للإجابة قبل المقارنة: همزات، ة/ه، ى/ي، تشكيل وتطويل، أرقام عربية، ومسافات.';

ALTER FUNCTION public.normalize_answer(text) SET search_path = public, pg_temp;
