export type Trip = {
  id: string;
  owner_id: string;
  title: string;
  source: string | null;
  destination: string | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
};

export type ParseStatus =
  | "pending"
  | "processing"
  | "success"
  | "partial"
  | "failed"
  | "unsupported";

export type TicketUpload = {
  id: string;
  trip_id: string;
  uploaded_by: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  parse_status: ParseStatus;
  parse_error: string | null;
  parsed_at: string | null;
  created_at: string;
};

export type TrainTicket = {
  id: string;
  trip_id: string;
  ticket_upload_id: string | null;
  train_name: string | null;
  train_number: string | null;
  pnr: string | null;
  source_station: string | null;
  destination_station: string | null;
  departure_datetime: string | null;
  arrival_datetime: string | null;
  travel_class: string | null;
  quota: string | null;
  booking_status: string | null;
  is_user_verified: boolean;
  raw_parse_json: unknown;
  created_at: string;
};

export type Passenger = {
  id: string;
  train_ticket_id: string;
  trip_id: string;
  name: string | null;
  age: number | null;
  gender: string | null;
  coach: string | null;
  seat_or_berth: string | null;
  status: string | null;
  created_at: string;
};
