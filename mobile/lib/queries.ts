import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "./supabase";
import type { Passenger, TicketUpload, TrainTicket, Trip } from "./types";

const keys = {
  trips: ["trips"] as const,
  trip: (id: string) => ["trip", id] as const,
  uploads: (tripId: string) => ["uploads", tripId] as const,
  tickets: (tripId: string) => ["tickets", tripId] as const,
  ticket: (id: string) => ["ticket", id] as const,
  passengers: (ticketId: string) => ["passengers", ticketId] as const,
};

export function useTrips() {
  return useQuery({
    queryKey: keys.trips,
    queryFn: async (): Promise<Trip[]> => {
      const { data, error } = await supabase
        .from("trips")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useTrip(id: string) {
  return useQuery({
    queryKey: keys.trip(id),
    queryFn: async (): Promise<Trip | null> => {
      const { data, error } = await supabase
        .from("trips")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

type CreateTripInput = {
  title: string;
  source?: string | null;
  destination?: string | null;
  start_date?: string | null;
  end_date?: string | null;
};

export function useCreateTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTripInput): Promise<Trip> => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("not signed in");
      const { data, error } = await supabase
        .from("trips")
        .insert({ ...input, owner_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.trips }),
  });
}

export function useUploads(tripId: string) {
  return useQuery({
    queryKey: keys.uploads(tripId),
    queryFn: async (): Promise<TicketUpload[]> => {
      const { data, error } = await supabase
        .from("ticket_uploads")
        .select("*")
        .eq("trip_id", tripId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: (q) => {
      const rows = (q.state.data ?? []) as TicketUpload[];
      const inFlight = rows.some(
        (r) => r.parse_status === "pending" || r.parse_status === "processing",
      );
      return inFlight ? 2000 : false;
    },
  });
}

export function useTickets(tripId: string) {
  return useQuery({
    queryKey: keys.tickets(tripId),
    queryFn: async (): Promise<TrainTicket[]> => {
      const { data, error } = await supabase
        .from("train_tickets")
        .select("*")
        .eq("trip_id", tripId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useTicket(id: string) {
  return useQuery({
    queryKey: keys.ticket(id),
    queryFn: async (): Promise<TrainTicket | null> => {
      const { data, error } = await supabase
        .from("train_tickets")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function usePassengers(ticketId: string) {
  return useQuery({
    queryKey: keys.passengers(ticketId),
    queryFn: async (): Promise<Passenger[]> => {
      const { data, error } = await supabase
        .from("passengers")
        .select("*")
        .eq("train_ticket_id", ticketId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSaveTicket(tripId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      ticket: Partial<TrainTicket> & { id: string };
      passengers: (Partial<Passenger> & { id: string })[];
    }) => {
      const { id, ...rest } = input.ticket;
      const { error: ticketErr } = await supabase
        .from("train_tickets")
        .update({ ...rest, is_user_verified: true })
        .eq("id", id);
      if (ticketErr) throw ticketErr;

      for (const p of input.passengers) {
        const { id: pid, ...prest } = p;
        const { error } = await supabase
          .from("passengers")
          .update(prest)
          .eq("id", pid);
        if (error) throw error;
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: keys.ticket(vars.ticket.id) });
      qc.invalidateQueries({ queryKey: keys.passengers(vars.ticket.id) });
      qc.invalidateQueries({ queryKey: keys.tickets(tripId) });
    },
  });
}

export const queryKeys = keys;
