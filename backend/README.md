# backend

FastAPI service that parses train ticket PDFs and writes the result back into Supabase.

## Setup

1. `cp .env.example .env` and fill in:
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — Settings → API.
   - `SUPABASE_JWT_SECRET` — Settings → API → JWT Secret (different from the keys above).
2. Install:
   ```
   pip install -e ".[dev]"
   ```
3. Run:
   ```
   uvicorn app.main:app --reload
   ```

## Endpoints

- `GET /health` → `{"status": "ok"}`
- `POST /parse-ticket-upload`, body `{"upload_id": "<uuid>"}`, header `Authorization: Bearer <supabase_jwt>`. Verifies the JWT, asserts the caller is a member of the upload's trip, downloads the PDF, parses it, and writes train_tickets + passengers rows.

## Tests

```
pytest
```

The fixture in `tests/fixtures/irctc_sample.txt` is a synthetic IRCTC layout. The first real PDF you try will likely uncover regex gaps — share the sample and we'll iterate.

## Deploy

`Dockerfile` produces a uvicorn image. Pick any host that can reach Supabase outbound (Railway, Fly, Render, Cloud Run).
