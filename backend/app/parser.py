"""IRCTC e-ticket PDF parser.

Pure text -> structured-data heuristics. The parser is best-effort: any field
the regex misses is returned as None. Callers decide whether the result is
'success', 'partial', or 'failed' based on which fields are populated.
"""

from __future__ import annotations

import io
import re
from dataclasses import dataclass, field
from datetime import datetime, timezone, timedelta

import pdfplumber
from dateutil import parser as date_parser

IST = timezone(timedelta(hours=5, minutes=30))


@dataclass
class ParsedPassenger:
    name: str | None = None
    age: int | None = None
    gender: str | None = None
    coach: str | None = None
    seat_or_berth: str | None = None
    status: str | None = None


@dataclass
class ParsedTicket:
    train_name: str | None = None
    train_number: str | None = None
    pnr: str | None = None
    source_station: str | None = None
    destination_station: str | None = None
    departure_datetime: datetime | None = None
    arrival_datetime: datetime | None = None
    travel_class: str | None = None
    quota: str | None = None
    booking_status: str | None = None
    passengers: list[ParsedPassenger] = field(default_factory=list)
    raw_text: str = ""


# ---------------------------------------------------------------------------
# Top-level entry points
# ---------------------------------------------------------------------------

def extract_text(pdf_bytes: bytes) -> str:
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        pages = [page.extract_text() or "" for page in pdf.pages]
    return "\n".join(pages).strip()


def parse_pdf(pdf_bytes: bytes) -> list[ParsedTicket]:
    """Parse a PDF byte string into one or more ParsedTickets.

    Returns an empty list for image-only PDFs so the caller can mark the
    upload `unsupported`.
    """
    text = extract_text(pdf_bytes)
    if not text:
        return []
    return parse_text(text)


def parse_text(text: str) -> list[ParsedTicket]:
    """Parse already-extracted text. Splits on PNR boundaries to handle
    multi-leg PDFs."""
    if not text.strip():
        return []
    chunks = _split_by_pnr(text)
    return [_parse_single(chunk) for chunk in chunks]


# ---------------------------------------------------------------------------
# Splitting
# ---------------------------------------------------------------------------

_PNR_LINE_RE = re.compile(r"PNR\s*(?:No\.?|Number)\s*[:\-]?\s*(\d{10})", re.IGNORECASE)


def _split_by_pnr(text: str) -> list[str]:
    matches = list(_PNR_LINE_RE.finditer(text))
    if len(matches) <= 1:
        return [text]
    chunks: list[str] = []
    for i, m in enumerate(matches):
        start = m.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        chunks.append(text[start:end])
    return chunks


# ---------------------------------------------------------------------------
# Field extractors
# ---------------------------------------------------------------------------

_TRAIN_RE = re.compile(
    r"Train\s*(?:No\.?|Number)\s*/?\s*Name?\s*[:\-]?\s*(\d{4,5})\s*[/\- ]\s*([A-Z0-9 .'\-]+?)(?:\s{2,}|\n|$)",
    re.IGNORECASE,
)
_QUOTA_RE = re.compile(r"Quota\s*[:\-]?\s*([A-Z0-9 ()]+?)(?:\s{2,}|\n|$)", re.IGNORECASE)
_CLASS_RE = re.compile(r"Class\s*[:\-]?\s*([A-Z0-9 ()]+?)(?:\s{2,}|\n|$)", re.IGNORECASE)
_FROM_RE = re.compile(r"\bFrom\s*[:\-]?\s*([A-Z .']+?\([A-Z]{2,5}\))", re.IGNORECASE)
_TO_RE = re.compile(r"\bTo\s*[:\-]?\s*([A-Z .']+?\([A-Z]{2,5}\))", re.IGNORECASE)
_DEP_RE = re.compile(
    r"(?:Scheduled\s+Departure|Departure\*?|Booked\s+From)\s*[:\-]?\s*"
    r"(\d{1,2}[-/][A-Za-z]{3}[-/]\d{2,4})\s+(\d{1,2}:\d{2})",
)
_ARR_RE = re.compile(
    r"(?:Scheduled\s+Arrival|Arrival\*?|Booked\s+To)\s*[:\-]?\s*"
    r"(\d{1,2}[-/][A-Za-z]{3}[-/]\d{2,4})\s+(\d{1,2}:\d{2})",
)
_BOARDING_DATE_RE = re.compile(
    r"Date\s+Of\s+Boarding\s*[:\-]?\s*(\d{1,2}[-/][A-Za-z]{3}[-/]\d{2,4})",
    re.IGNORECASE,
)
_BOOKING_STATUS_RE = re.compile(
    r"Booking\s+Status\s*[:\-]?\s*([A-Z]{2,5}[/A-Z0-9 ]*)",
    re.IGNORECASE,
)


def _first(rx: re.Pattern, text: str, group: int = 1) -> str | None:
    m = rx.search(text)
    if not m:
        return None
    return m.group(group).strip()


def _parse_dt(date_str: str, time_str: str) -> datetime | None:
    try:
        # date_str like "15-Feb-2026" or "15/02/2026"; time_str like "16:55"
        normalized = date_str.replace("/", "-")
        dt = date_parser.parse(f"{normalized} {time_str}")
        # Anchor to IST since IRCTC tickets are always Indian time.
        return dt.replace(tzinfo=IST)
    except (ValueError, OverflowError):
        return None


# ---------------------------------------------------------------------------
# Passenger table
# ---------------------------------------------------------------------------

# Matches lines like:
#   "1   JOHN DOE         30  M    CNF/B1/12     CNF/B1/12"
#   "1.  JANE SMITH       28  Female  WL/45      RAC/A1/3"
# Captures: serial, name, age, gender, booking_status, current_status
_PASSENGER_LINE_RE = re.compile(
    r"^\s*(\d{1,2})[.\)]?\s+"
    r"([A-Z][A-Z .'\-]{1,40}?)\s{2,}"
    r"(\d{1,3})\s+"
    r"(Male|Female|Transgender|M|F|T)\s+"
    r"([A-Z][A-Z0-9/ \-]*?)\s{2,}"
    r"([A-Z][A-Z0-9/ \-]*?)\s*$",
    re.IGNORECASE | re.MULTILINE,
)

_GENDER_NORM = {"M": "Male", "F": "Female", "T": "Transgender"}

# Status strings that include an allotted coach/seat, e.g. "CNF/B1/12".
_ALLOT_RE = re.compile(r"^([A-Z]{2,4})/([A-Z0-9]+)/([A-Z0-9]+)$")


def _parse_passengers(text: str) -> list[ParsedPassenger]:
    out: list[ParsedPassenger] = []
    for m in _PASSENGER_LINE_RE.finditer(text):
        _, name, age_s, gender, _booking, current = m.groups()
        age = int(age_s) if age_s.isdigit() else None
        gender_norm = _GENDER_NORM.get(gender.upper(), gender.title())
        coach: str | None = None
        seat: str | None = None
        status: str | None = current.strip()
        allot = _ALLOT_RE.match(status) if status else None
        if allot:
            status, coach, seat = allot.group(1), allot.group(2), allot.group(3)
        out.append(
            ParsedPassenger(
                name=name.strip().title(),
                age=age,
                gender=gender_norm,
                coach=coach,
                seat_or_berth=seat,
                status=status,
            )
        )
    return out


# ---------------------------------------------------------------------------
# Single-ticket parse
# ---------------------------------------------------------------------------

def _parse_single(text: str) -> ParsedTicket:
    ticket = ParsedTicket(raw_text=text)

    pnr_m = _PNR_LINE_RE.search(text)
    if pnr_m:
        ticket.pnr = pnr_m.group(1)

    train_m = _TRAIN_RE.search(text)
    if train_m:
        ticket.train_number = train_m.group(1).strip()
        ticket.train_name = train_m.group(2).strip().title()

    ticket.quota = _first(_QUOTA_RE, text)
    ticket.travel_class = _first(_CLASS_RE, text)
    ticket.source_station = _first(_FROM_RE, text)
    ticket.destination_station = _first(_TO_RE, text)
    ticket.booking_status = _first(_BOOKING_STATUS_RE, text)

    dep_m = _DEP_RE.search(text)
    if dep_m:
        ticket.departure_datetime = _parse_dt(dep_m.group(1), dep_m.group(2))
    elif (board_m := _BOARDING_DATE_RE.search(text)):
        ticket.departure_datetime = _parse_dt(board_m.group(1), "00:00")

    arr_m = _ARR_RE.search(text)
    if arr_m:
        ticket.arrival_datetime = _parse_dt(arr_m.group(1), arr_m.group(2))

    ticket.passengers = _parse_passengers(text)
    return ticket


# ---------------------------------------------------------------------------
# Helpers used by the API layer
# ---------------------------------------------------------------------------

REQUIRED_FIELDS = ("pnr", "train_number", "source_station", "destination_station")


def classify_status(tickets: list[ParsedTicket]) -> str:
    """Return 'success', 'partial', or 'failed' for a parse result."""
    if not tickets:
        return "failed"
    for t in tickets:
        for f in REQUIRED_FIELDS:
            if not getattr(t, f):
                return "partial"
    return "success"


def ticket_to_db_row(t: ParsedTicket, trip_id: str, upload_id: str) -> dict:
    return {
        "trip_id": trip_id,
        "ticket_upload_id": upload_id,
        "train_name": t.train_name,
        "train_number": t.train_number,
        "pnr": t.pnr,
        "source_station": t.source_station,
        "destination_station": t.destination_station,
        "departure_datetime": (
            t.departure_datetime.astimezone(timezone.utc).isoformat()
            if t.departure_datetime
            else None
        ),
        "arrival_datetime": (
            t.arrival_datetime.astimezone(timezone.utc).isoformat()
            if t.arrival_datetime
            else None
        ),
        "travel_class": t.travel_class,
        "quota": t.quota,
        "booking_status": t.booking_status,
        "raw_parse_json": {"raw_text": t.raw_text},
    }


def passenger_to_db_row(p: ParsedPassenger, train_ticket_id: str, trip_id: str) -> dict:
    return {
        "train_ticket_id": train_ticket_id,
        "trip_id": trip_id,
        "name": p.name,
        "age": p.age,
        "gender": p.gender,
        "coach": p.coach,
        "seat_or_berth": p.seat_or_berth,
        "status": p.status,
    }
