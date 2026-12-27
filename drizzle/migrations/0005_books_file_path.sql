-- الكتب القديمة اتخزنت برابط عام في books.file_url، والكود الجديد بيقرا file_path.
-- الميجريشن دي بتضيف العمود لو ناقص وتملاه من الرابط الموجود، من غير ما حد يرفع الملفات تاني.
-- التطبيق بيقرا الاتنين، فالصفوف القديمة شغالة قبل وبعد الميجريشن.

alter table public.books add column if not exists file_path text;

-- 1) رابط عام في bucket الـpdfs: نستخرج مسار الملف جوه الـbucket.
update public.books
   set file_path = regexp_replace(file_url, '^.*/storage/v1/object/public/pdfs/', '')
 where coalesce(file_path, '') = ''
   and file_url like '%/storage/v1/object/public/pdfs/%';

-- 2) الصفوف اللي رفعها التطبيق: العمود فيه مسار جوه resources مش رابط.
update public.books
   set file_path = file_url
 where coalesce(file_path, '') = ''
   and file_url is not null
   and file_url not like 'http%';

-- 3) أي صف لسه فاضي: نسيبه فاضي، والتطبيق هيقول للمدرس إن الملف مش مرفوع بدل ما يبوظ.
