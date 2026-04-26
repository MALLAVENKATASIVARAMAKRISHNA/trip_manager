import logging
from datetime import datetime, timezone

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .auth import get_current_user_id
from .parser import (
    classify_status,
    parse_pdf,
    passenger_to_db_row,
    ticket_to_db_row,
)
from .schemas import ParseRequest, ParseResult, PassengerOut, TrainTicketOut
from .settings import settings
from .supabase_admin import admin, assert_trip_member, download_pdf

logger = logging.getLogger("trip_palner.parser")
logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Trip Planner Parser", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/parse-ticket-upload", response_model=ParseResult)
def parse_ticket_upload(
    body: ParseRequest,
    user_id: str = Depends(get_current_user_id),
) -> ParseResult:
    db = admin()

    upload_res = (
        db.table("ticket_uploads").select("*").eq("id", body.upload_id).limit(1).execute()
    )
    if not upload_res.data:
        raise HTTPException(status_code=404, detail="upload not found")
    upload = upload_res.data[0]

    trip_id = upload["trip_id"]
    storage_path = upload["storage_path"]

    assert_trip_member(user_id, trip_id)

    db.table("ticket_uploads").update({"parse_status": "processing"}).eq(
        "id", body.upload_id
    ).execute()

    try:
        pdf_bytes = download_pdf(storage_path)
        tickets = parse_pdf(pdf_bytes)
    except Exception as e:  # noqa: BLE001
        logger.exception("parse failed for upload %s", body.upload_id)
        db.table("ticket_uploads").update(
            {
                "parse_status": "failed",
                "parse_error": str(e)[:1000],
                "parsed_at": datetime.now(timezone.utc).isoformat(),
            }
        ).eq("id", body.upload_id).execute()
        return ParseResult(
            upload_id=body.upload_id,
            parse_status="failed",
            tickets_created=0,
            parse_error=str(e),
        )

    if not tickets:
        db.table("ticket_uploads").update(
            {
                "parse_status": "unsupported",
                "parse_error": "no extractable text (image-only PDF?)",
                "parsed_at": datetime.now(timezone.utc).isoformat(),
            }
        ).eq("id", body.upload_id).execute()
        return ParseResult(
            upload_id=body.upload_id,
            parse_status="unsupported",
            tickets_created=0,
            parse_error="no extractable text",
        )

    created_rows: list[TrainTicketOut] = []
    for parsed in tickets:
        row = ticket_to_db_row(parsed, trip_id, body.upload_id)
        ins = db.table("train_tickets").insert(row).execute()
        if not ins.data:
            continue
        ticket_id = ins.data[0]["id"]
        if parsed.passengers:
            db.table("passengers").insert(
                [passenger_to_db_row(p, ticket_id, trip_id) for p in parsed.passengers]
            ).execute()
        created_rows.append(
            TrainTicketOut(
                train_name=parsed.train_name,
                train_number=parsed.train_number,
                pnr=parsed.pnr,
                source_station=parsed.source_station,
                destination_station=parsed.destination_station,
                departure_datetime=parsed.departure_datetime.isoformat()
                if parsed.departure_datetime
                else None,
                arrival_datetime=parsed.arrival_datetime.isoformat()
                if parsed.arrival_datetime
                else None,
                travel_class=parsed.travel_class,
                quota=parsed.quota,
                booking_status=parsed.booking_status,
                passengers=[
                    PassengerOut(
                        name=p.name,
                        age=p.age,
                        gender=p.gender,
                        coach=p.coach,
                        seat_or_berth=p.seat_or_berth,
                        status=p.status,
                    )
                    for p in parsed.passengers
                ],
            )
        )

    status = classify_status(tickets)
    db.table("ticket_uploads").update(
        {
            "parse_status": status,
            "parse_error": None,
            "parsed_at": datetime.now(timezone.utc).isoformat(),
        }
    ).eq("id", body.upload_id).execute()

    return ParseResult(
        upload_id=body.upload_id,
        parse_status=status,
        tickets_created=len(created_rows),
        tickets=created_rows,
    )
