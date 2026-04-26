# Scope

## In Scope for V1

This version is intentionally narrow. It is not a full trip management app yet. It is a trip shell with one implemented feature: train ticket management.

### Included

- mobile app built with Expo
- user authentication
- Google sign-in via Supabase Auth OAuth
- create trip
- view existing trips
- select a trip
- train ticket management entry point
- upload multiple train ticket PDFs
- store original PDF files in Supabase Storage
- parse uploaded PDFs with FastAPI
- extract train and passenger details
- save parsed results in Supabase Postgres
- show parsed ticket data in the app
- allow user correction of parsed data
- support multiple tickets under one trip
- support multiple passengers under one ticket

## Out of Scope for V1

These items should not be built in the first version:

- flight ticket management
- hotel booking management
- bus ticket management
- complete itinerary planning
- expense splitting
- packing checklist
- chat
- notifications
- OCR-heavy document scanning pipeline
- support guarantees for every train ticket PDF format
- AI trip planning
- real-time collaboration
- admin dashboard
- analytics

## Assumptions

- User uploads PDF files manually
- Parsing may be imperfect across different ticket layouts
- User can review and correct parsed output
- Original PDF is the source of truth for reference
- One trip can have many uploads and many train tickets

## V1 Success Criteria

V1 is successful if a user can:

1. log in
2. create or select a trip
3. upload multiple train ticket PDFs
4. store original files successfully
5. get structured train and passenger data from at least common PDF formats
6. review and edit parsed details inside the app

## Risks

- PDF structures may vary significantly
- Some PDFs may be image-based and not text-readable
- Generic parsing across all ticket formats will be unreliable without iteration

## Practical V1 Position

The first release should optimize for:

- reliable upload flow
- clean trip-to-ticket organization
- preserving original files
- editable parsed output

It should not optimize for:

- perfect universal parsing
- complex automation
- broad trip feature coverage
