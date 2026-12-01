# ENG MOUSA — visual and functional completion

## Goal
Redesign the existing Eng Mousa platform as a polished Arabic-first learning app for mobile and desktop, while preserving its current routes, accounts, database data, storage files, and working learning flows.

## Plan
1. **Map and protect the existing system.** Finish tracing every public, student, and staff page plus the live database policies, storage rules, authentication, curriculum, assessment, progress, and reporting flows. Record existing behavior and regression checks; do not delete or rename data, tables, routes, or working functions.
2. **Establish the shared visual system.** Replace the current generic styling with the requested warm light surfaces, navy typography, electric-blue/cyan interactions, restrained yellow accents, Cairo/Tajawal typography, consistent icons, accessible contrast, reduced-motion support, and responsive spacing. Preserve the real teacher photo and use no invented curriculum content.
3. **Redesign every existing screen.** Rebuild the homepage sections and real-teacher portrait treatment; unify login/setup/signup, student dashboard, grade/term/unit/lesson, PDF, assessment/attempt/results/profile, and staff dashboard, curriculum, books, student/code, assessment/grading, reports, and announcement screens. Use app-like bottom navigation on mobile and wide desktop navigation/sidebar patterns, retaining each current URL.
4. **Complete only verified functional gaps.** Repair existing flows rather than replacing them: username/password and access-code sign-in (QR only as a secure representation of existing access codes), role checks, grade/term/unit/lesson management, private PDF upload and signed viewing, assessment start/save/submit, persisted scores and progress, and reports based on actual records. Keep answer keys and privileged operations behind existing database/server protections. Add schema changes only if inspection proves they are necessary, and only additively with matching grants/RLS; never seed fake content.
5. **Validate and deliver.** Run project tests and inspect build/runtime errors. Verify mobile and desktop for overflow, navigation, and visual consistency. With a real authorized test session and real input, exercise sign-in, PDF upload/open, assessment submission, saved result/progress, and report readback where the available project access permits; clean up only test records created for verification. Report any flow blocked by missing access, credentials, or real curriculum files instead of claiming it passed.

## Technical details
- Keep TanStack Start routes and existing generated integration files; do not edit managed auth/client/type files by hand.
- Use existing Lovable Cloud tables, RLS, security-definer assessment functions, and private `resources` storage. Never expose answer keys or secrets to student-facing code.
- Keep the six grades and two terms per grade; do not invent official units, lessons, or questions.
- Preserve username-based accounts and separate role records. Any new server-side flow must follow current auth middleware and server-function rules.
- Add/adjust tests only for concrete rules or regressions, not snapshots or styling.
