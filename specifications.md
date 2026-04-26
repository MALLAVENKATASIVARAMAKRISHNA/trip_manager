# Specifications

## Product Summary

This app is a mobile-first trip management product. The broader app may contain multiple trip-related features later, but V1 focuses only on train ticket management.

The app must let users log in, select or create a trip, upload multiple train ticket PDFs for that trip, store the original files, parse train and passenger information, and present the extracted data back to the user for review and correction.

## Target Platform

- Primary platform: mobile
- Frontend framework: Expo React Native

## System Components

### Mobile App

Responsibilities:

- user login
- trip list display
- new trip creation
- trip selection
- train ticket PDF upload
- parsed ticket display
- manual correction of parsed data

### Supabase

Responsibilities:

- authentication
- relational database
- file storage for original PDFs

### FastAPI Service

Responsibilities:

- receive parse requests for uploaded PDFs
- fetch or accept PDF files
- extract train and passenger details
- normalize parsed output
- save parsed data into Supabase Postgres
- report parse status

## Functional Requirements

### Authentication

- User must be able to log in
- Login must support Google sign-in via Supabase Auth OAuth
- User identity must be tied to owned or accessible trips

### Trip Management

- User can create a new trip
- User can view existing trips
- User can select one trip before managing tickets

### Train Ticket Management

- User can open Train Tickets Management for a selected trip
- User can upload multiple PDF files
- System must store the original PDF files
- System must parse each uploaded PDF
- System must support multiple tickets for the same trip
- System must support multiple passengers per ticket
- System must show parsed train and passenger details
- User must be able to edit extracted fields

## Expected Data Extraction

### Train-Level Fields

- train name
- train number
- PNR
- source station
- destination station
- departure date
- departure time
- arrival date
- arrival time
- class
- quota
- booking status

### Passenger-Level Fields

- passenger name
- age
- gender
- coach
- seat or berth
- passenger status

## Data Model

### `profiles`

- `id` (FK auth.users)
- `display_name`
- `email`
- `created_at`

### `trips`

- `id`
- `owner_id` (FK auth.users)
- `title`
- `source`
- `destination`
- `start_date`
- `end_date`
- `created_at`

### `trip_members`

- `trip_id` (FK trips)
- `user_id` (FK auth.users)
- `role` (`owner` | `member`)
- `created_at`
- primary key: (`trip_id`, `user_id`)

The owner is auto-inserted on trip creation via trigger. RLS enforces access via `is_trip_member(trip_id, auth.uid())`.

### `ticket_uploads`

- `id`
- `trip_id`
- `uploaded_by`
- `file_name`
- `storage_path`
- `mime_type`
- `parse_status` — one of `pending | processing | success | partial | failed | unsupported`
- `parse_error`
- `parsed_at`
- `created_at`

### `train_tickets`

- `id`
- `trip_id`
- `ticket_upload_id`
- `train_name`
- `train_number`
- `pnr`
- `source_station`
- `destination_station`
- `departure_datetime`
- `arrival_datetime`
- `travel_class`
- `quota`
- `booking_status`
- `is_user_verified`
- `raw_parse_json`
- `created_at`

### `passengers`

- `id`
- `train_ticket_id`
- `trip_id` (denormalized for RLS)
- `name`
- `age`
- `gender`
- `coach`
- `seat_or_berth`
- `status`
- `created_at`

## API Boundaries

### Supabase-facing app actions

- login
- fetch trips
- create trip
- upload PDF to storage
- fetch parsed tickets for a trip
- update ticket details
- update passenger details

### FastAPI endpoints

- `POST /parse-ticket-upload`
  - input: trip id, upload id, storage path or signed URL
  - action: parse PDF and save results

- `GET /health`
  - service health check

## Parsing Requirements

- Parsing should work for many train ticket PDF layouts where possible
- Parsing should be treated as best-effort, not guaranteed perfect
- Original PDF must always be preserved even if parsing fails
- Partial extraction is acceptable
- Manual review and correction is required in the app

## Error Handling

- If parsing fails, upload record should show failure state
- If parsing is partial, extracted fields should still be stored
- If duplicate PDFs are uploaded, V1 may allow duplicates unless deduplication is added later

## Non-Functional Requirements

- Mobile-first UX
- Clear status for upload and parsing progress
- Secure file storage
- User data isolation by trip ownership or membership
- Maintainable separation between app, storage, database, and parser service
