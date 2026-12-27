<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Architecture rules

- Accounts are username-based; `usernameToEmail` maps to an internal auth email so students never see email — keep all sign-in paths using it.
- Accounts are created only server-side (`src/lib/accounts.functions.ts`) with the admin client after a role check; roles live in `user_roles`. Public self-signup (`selfSignup`) is the one public path: it hardcodes role `student`, re-validates the Arabic four-part name and Egyptian mobile numbers, and signs the student in client-side via `usernameToEmail`.
- Assessment grading, attempt limits and answer keys live in SQL security-definer functions (start_attempt/save_answer/submit_attempt/get_assessment_questions); students never read `questions` directly.
- Content visibility is enforced by RLS helpers (can_view_term/unit/lesson/assessment) keyed on the student's grade; PDFs are in the private `resources` bucket served via signed URLs.
- Keep page metadata in a shared helper and give every content leaf its own title, description, Open Graph title/description/type, and Twitter card so page sharing stays consistent.
- QR sign-in must encode only an existing access code into the public login URL; redeem it through the server function before verifying the short-lived sign-in token, without storing or logging credentials.
- Bulk assessment import uses a pure parser and never invents or guesses correct answers; questions without a matched answer key are skipped and reported.

