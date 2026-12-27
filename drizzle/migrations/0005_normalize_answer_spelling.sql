-- تصحيح الإجابات القصيرة كان بيقارن النص حرفيًا، فالطالب اللي يعرف الإجابة
-- بيتحسب غلط لو كتب «احمد» بدل «أحمد» أو «مدرسه» بدل «مدرسة».
-- الدالة دي بتوحّد الشكل قبل المقارنة: الهمزات، والة/اله، والى/الي،
-- والتشكيل والتطويل، والأرقام العربية، والمسافات الزايدة.
-- نفس التوقيع اللي submit_attempt و grade_answer بينادوا بيه، فمفيش تغيير فيهم.

create or replace function public.normalize_answer(_s text) returns text
language sql immutable as $$
  select btrim(
    regexp_replace(                                        -- 1) المسافات
      regexp_replace(                                      -- 2) علامات الترقيم
        regexp_replace(                                    -- 3) ى -> ي
          regexp_replace(                                  -- 4) ة -> ه
            regexp_replace(                                -- 5) أ إ آ -> ا
              regexp_replace(                              -- 6) التشكيل والتطويل
                translate(lower(coalesce(_s, '')),
                  '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'),
                '[ًٌٍَُِّْـ]', '', 'g'),
              '[أإآٱ]', 'ا', 'g'),
            'ة', 'ه', 'g'),
          'ى', 'ي', 'g'),
        '[^a-z0-9ء-ي ]', '', 'g'),
      '\s+', ' ', 'g')
  )
$$;

comment on function public.normalize_answer(text) is
  'شكل موحّد للإجابة قبل المقارنة: همزات، ة/ه، ى/ي، تشكيل وتطويل، أرقام عربية، ومسافات.';

ALTER FUNCTION public.normalize_answer(text) SET search_path = public, pg_temp;
