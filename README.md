# LearnMate PH

A colorful practice reviewer for Grade 2 and Grade 5 learners in the Philippines, with student accounts, a teacher dashboard, and an AI helper that turns lesson files into quiz questions.

**Live demo:** https://learnmate-ph.vercel.app

## Features
- **Student accounts:** sign up with a username and password, take timed quizzes, and keep a score history.
- **Subjects by grade:** Grade 2 and Grade 5 lists, filtered by quarter and difficulty (English, Filipino, Mathematics, Science, Makabansa, GMRC, MAPEH, EPP and more).
- **Teacher dashboard:** one teacher account sees every student's quizzes, averages and activity, and can reset passwords.
- **Question generator:** upload a PDF, Word file, text or image and get multiple-choice questions to review before publishing.
- **Shared question bank:** questions the teacher adds are saved online for all students.

## Built with
Next.js 16 · React 19 · TypeScript · Supabase (PostgreSQL) · Vercel · Gemini or Claude API for question generation

## Run it locally
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values.
3. Run `supabase-setup.sql` once in the Supabase SQL Editor.
4. `npm run dev`, then open http://localhost:3000

## Security notes
Passwords are hashed with bcrypt, sessions use signed httpOnly cookies, and the database is reachable only from the server. Secrets live in `.env.local` and Vercel settings, never in the repository.
