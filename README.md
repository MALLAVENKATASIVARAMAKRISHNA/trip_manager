# Trip Planner

Mobile-first trip management app focused initially on train ticket management.

## V1 Goal

Build one working feature inside a larger trip app flow:

1. User logs in
2. User creates or selects a trip
3. User opens Train Tickets Management
4. User uploads multiple train ticket PDFs
5. Original PDFs are stored
6. A Python service parses train and passenger details
7. Parsed data is stored and shown back to the user
8. User can review and correct extracted details

## Tech Stack

- Mobile app: Expo React Native
- Auth: Supabase Auth (Google OAuth)
- Database: Supabase Postgres
- File storage: Supabase Storage
- PDF processing: FastAPI in Python

## Repo layout

- `mobile/` — Expo React Native app (auth, trip CRUD, upload, review)
- `backend/` — FastAPI parser service
- `supabase/` — SQL migrations and storage bucket policies
- root `*.md` — product scope and specifications

## Quick start

1. **Supabase**: run `supabase/migrations/0001_init.sql` then `supabase/storage/0001_bucket.sql` in the SQL editor (or `supabase db push`).
2. **Backend**: see `backend/README.md` — fill `.env`, `pip install -e .`, `uvicorn app.main:app --reload`, `pytest`.
3. **Mobile**: see `mobile/README.md` — fill `.env`, `npm install`, `npx expo run:android` or `run:ios` (a dev build, not Expo Go).

## Core V1 Entities

- `users`
- `trips`
- `trip_members`
- `ticket_uploads`
- `train_tickets`
- `passengers`

## Primary User Flow

1. Login with Supabase Auth (Google sign-in)
2. View previous trips or create a new trip
3. Select a trip
4. Open Train Tickets Management
5. Upload multiple PDF files
6. Store the original PDF files in Supabase Storage
7. Trigger FastAPI parsing
8. Save extracted train tickets and passengers in Supabase Postgres
9. Display parsed results for editing and confirmation

## V1 Principles

- Keep the first release narrow
- Support multiple PDFs per trip
- Support multiple train tickets per trip
- Support multiple passengers per ticket
- Always store the original PDF
- Treat parsing as best-effort and allow manual correction

## Status

V1 scaffold is in place: Supabase schema with RLS, FastAPI parser (with IRCTC fixture test), Expo app with Google sign-in, trip CRUD, multi-PDF upload, and an editable review screen. Real PDF parsing is best-effort — expect to iterate the parser regex against actual booking PDFs.
