import { supabase } from "./supabase";

const API_URL = process.env.EXPO_PUBLIC_API_URL;
if (!API_URL) {
  throw new Error("Missing EXPO_PUBLIC_API_URL in .env");
}

async function authedFetch(path: string, init: RequestInit = {}) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("not signed in");

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }
  return res.json();
}

export type ParseResult = {
  upload_id: string;
  parse_status:
    | "pending"
    | "processing"
    | "success"
    | "partial"
    | "failed"
    | "unsupported";
  tickets_created: number;
  parse_error: string | null;
};

export async function parseTicketUpload(uploadId: string): Promise<ParseResult> {
  return authedFetch("/parse-ticket-upload", {
    method: "POST",
    body: JSON.stringify({ upload_id: uploadId }),
  });
}
