# LearnMate PH

A colorful elementary practice reviewer built with Next.js, React and TypeScript.

## Requirements
- Node.js 20.9 or newer
- npm

## Run locally
1. Extract the ZIP file.
2. Open the `learnmate-ph` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open http://localhost:3000.

## Included features
- Student and teacher modes (demo role switch; no real authentication)
- Grade 2 and Grade 5 practice content
- English, Mathematics, Science, Filipino and Araling Panlipunan
- Quarter and difficulty filters
- Timed multiple-choice quizzes, scoring and explanations
- Quiz history and progress summaries
- Teacher question creation and deletion
- Local browser storage for custom questions and attempts

## Important notes
- This is a local-first starter application. Data is stored in the browser that is used to run it. Clearing browser storage removes locally saved records.
- Teacher mode is a demonstration interface, not secure access control. Add a server-side authentication system and database before deploying for real students.
- Sample questions are original practice questions and are not represented as official DepEd assessment materials. Verify lessons against the current curriculum before classroom use.

## Accounts (teacher + students)
See `.env.example` for the settings and `supabase-setup.sql` for the database tables.
