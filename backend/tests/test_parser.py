from pathlib import Path

from app.parser import classify_status, parse_text

FIXTURE = Path(__file__).parent / "fixtures" / "irctc_sample.txt"


def test_parse_irctc_sample_extracts_train_fields():
    text = FIXTURE.read_text()
    tickets = parse_text(text)

    assert len(tickets) == 1
    t = tickets[0]
    assert t.pnr == "1234567890"
    assert t.train_number == "12345"
    assert t.train_name and "Rajdhani" in t.train_name
    assert t.source_station and "NEW DELHI" in t.source_station.upper()
    assert t.destination_station and "HOWRAH" in t.destination_station.upper()
    assert t.travel_class and "2A" in t.travel_class
    assert t.quota and "GENERAL" in t.quota.upper()
    assert t.booking_status == "CNF"
    assert t.departure_datetime is not None
    assert t.arrival_datetime is not None


def test_parse_irctc_sample_extracts_passengers():
    text = FIXTURE.read_text()
    tickets = parse_text(text)
    passengers = tickets[0].passengers

    assert len(passengers) == 2
    assert passengers[0].name == "John Doe"
    assert passengers[0].age == 30
    assert passengers[0].gender == "Male"
    assert passengers[0].coach == "B1"
    assert passengers[0].seat_or_berth == "12"
    assert passengers[0].status == "CNF"

    assert passengers[1].name == "Jane Smith"
    assert passengers[1].gender == "Female"
    assert passengers[1].coach == "B1"
    assert passengers[1].seat_or_berth == "13"


def test_classify_status_success_when_all_required_fields_present():
    tickets = parse_text(FIXTURE.read_text())
    assert classify_status(tickets) == "success"


def test_empty_text_returns_no_tickets():
    assert parse_text("") == []
    assert classify_status([]) == "failed"
