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

## Planned Architecture

- `mobile/`
  - Expo app
  - authentication
  - trip selection and creation
  - train ticket upload and review screens
- `backend/`
  - FastAPI app
  - PDF parsing logic
  - endpoints for processing uploaded files
- `docs/` or root docs
  - product planning and scope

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

## Next Build Steps

1. Set up Expo app
2. Set up Supabase project and schema
3. Set up FastAPI parser service
4. Build auth and trip selection flow
5. Build PDF upload and parsed result screens
