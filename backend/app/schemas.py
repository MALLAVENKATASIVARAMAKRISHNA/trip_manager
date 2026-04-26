from pydantic import BaseModel, Field


class ParseRequest(BaseModel):
    upload_id: str = Field(..., description="ticket_uploads.id")


class PassengerOut(BaseModel):
    name: str | None = None
    age: int | None = None
    gender: str | None = None
    coach: str | None = None
    seat_or_berth: str | None = None
    status: str | None = None


class TrainTicketOut(BaseModel):
    train_name: str | None = None
    train_number: str | None = None
    pnr: str | None = None
    source_station: str | None = None
    destination_station: str | None = None
    departure_datetime: str | None = None
    arrival_datetime: str | None = None
    travel_class: str | None = None
    quota: str | None = None
    booking_status: str | None = None
    passengers: list[PassengerOut] = []


class ParseResult(BaseModel):
    upload_id: str
    parse_status: str
    tickets_created: int
    tickets: list[TrainTicketOut] = []
    parse_error: str | None = None
