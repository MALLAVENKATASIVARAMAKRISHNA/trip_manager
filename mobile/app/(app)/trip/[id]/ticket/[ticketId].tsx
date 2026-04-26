import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button } from "../../../../../components/Button";
import { StatusChip } from "../../../../../components/StatusChip";
import { TextField } from "../../../../../components/TextField";
import {
  usePassengers,
  useSaveTicket,
  useTicket,
} from "../../../../../lib/queries";
import type { Passenger, TrainTicket } from "../../../../../lib/types";

type TicketDraft = Pick<
  TrainTicket,
  | "train_name"
  | "train_number"
  | "pnr"
  | "source_station"
  | "destination_station"
  | "departure_datetime"
  | "arrival_datetime"
  | "travel_class"
  | "quota"
  | "booking_status"
>;

type PassengerDraft = Pick<
  Passenger,
  "name" | "age" | "gender" | "coach" | "seat_or_berth" | "status"
>;

const empty: TicketDraft = {
  train_name: "",
  train_number: "",
  pnr: "",
  source_station: "",
  destination_station: "",
  departure_datetime: "",
  arrival_datetime: "",
  travel_class: "",
  quota: "",
  booking_status: "",
};

export default function EditTicket() {
  const { id, ticketId } = useLocalSearchParams<{ id: string; ticketId: string }>();
  const router = useRouter();

  const ticketQ = useTicket(ticketId!);
  const passengersQ = usePassengers(ticketId!);
  const save = useSaveTicket(id!);

  const [draft, setDraft] = useState<TicketDraft>(empty);
  const [pdrafts, setPdrafts] = useState<(PassengerDraft & { id: string })[]>([]);

  useEffect(() => {
    if (!ticketQ.data) return;
    const t = ticketQ.data;
    setDraft({
      train_name: t.train_name ?? "",
      train_number: t.train_number ?? "",
      pnr: t.pnr ?? "",
      source_station: t.source_station ?? "",
      destination_station: t.destination_station ?? "",
      departure_datetime: t.departure_datetime ?? "",
      arrival_datetime: t.arrival_datetime ?? "",
      travel_class: t.travel_class ?? "",
      quota: t.quota ?? "",
      booking_status: t.booking_status ?? "",
    });
  }, [ticketQ.data]);

  useEffect(() => {
    if (!passengersQ.data) return;
    setPdrafts(
      passengersQ.data.map((p) => ({
        id: p.id,
        name: p.name ?? "",
        age: p.age,
        gender: p.gender ?? "",
        coach: p.coach ?? "",
        seat_or_berth: p.seat_or_berth ?? "",
        status: p.status ?? "",
      })),
    );
  }, [passengersQ.data]);

  if (ticketQ.isLoading || passengersQ.isLoading || !ticketQ.data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  const setField = <K extends keyof TicketDraft>(k: K, v: TicketDraft[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  const setPField = (
    idx: number,
    k: keyof PassengerDraft,
    v: string,
  ) => {
    setPdrafts((arr) => {
      const next = [...arr];
      const cur = next[idx];
      if (k === "age") {
        const n = parseInt(v, 10);
        next[idx] = { ...cur, age: Number.isFinite(n) ? n : null };
      } else {
        next[idx] = { ...cur, [k]: v };
      }
      return next;
    });
  };

  const onSave = async () => {
    try {
      await save.mutateAsync({
        ticket: {
          id: ticketId!,
          ...draft,
          departure_datetime: draft.departure_datetime || null,
          arrival_datetime: draft.arrival_datetime || null,
        },
        passengers: pdrafts.map((p) => ({
          id: p.id,
          name: p.name || null,
          age: p.age,
          gender: p.gender || null,
          coach: p.coach || null,
          seat_or_berth: p.seat_or_berth || null,
          status: p.status || null,
        })),
      });
      router.back();
    } catch (e) {
      Alert.alert("Save failed", (e as Error).message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {ticketQ.data.is_user_verified && (
        <View style={styles.verifiedRow}>
          <StatusChip status="success" />
          <Text style={styles.verifiedText}>Verified by you</Text>
        </View>
      )}

      <Text style={styles.section}>Train</Text>
      <TextField label="Train number" value={draft.train_number ?? ""} onChangeText={(v) => setField("train_number", v)} />
      <TextField label="Train name" value={draft.train_name ?? ""} onChangeText={(v) => setField("train_name", v)} />
      <TextField label="PNR" value={draft.pnr ?? ""} onChangeText={(v) => setField("pnr", v)} keyboardType="number-pad" />
      <TextField label="From" value={draft.source_station ?? ""} onChangeText={(v) => setField("source_station", v)} />
      <TextField label="To" value={draft.destination_station ?? ""} onChangeText={(v) => setField("destination_station", v)} />
      <TextField label="Departure (ISO)" value={draft.departure_datetime ?? ""} onChangeText={(v) => setField("departure_datetime", v)} autoCapitalize="none" />
      <TextField label="Arrival (ISO)" value={draft.arrival_datetime ?? ""} onChangeText={(v) => setField("arrival_datetime", v)} autoCapitalize="none" />
      <TextField label="Class" value={draft.travel_class ?? ""} onChangeText={(v) => setField("travel_class", v)} />
      <TextField label="Quota" value={draft.quota ?? ""} onChangeText={(v) => setField("quota", v)} />
      <TextField label="Booking status" value={draft.booking_status ?? ""} onChangeText={(v) => setField("booking_status", v)} />

      <Text style={styles.section}>Passengers</Text>
      {pdrafts.length === 0 && (
        <Text style={styles.empty}>No passengers parsed.</Text>
      )}
      {pdrafts.map((p, idx) => (
        <View key={p.id} style={styles.passengerCard}>
          <Text style={styles.passengerHeader}>Passenger {idx + 1}</Text>
          <TextField label="Name" value={p.name ?? ""} onChangeText={(v) => setPField(idx, "name", v)} />
          <TextField label="Age" value={p.age?.toString() ?? ""} onChangeText={(v) => setPField(idx, "age", v)} keyboardType="number-pad" />
          <TextField label="Gender" value={p.gender ?? ""} onChangeText={(v) => setPField(idx, "gender", v)} />
          <TextField label="Coach" value={p.coach ?? ""} onChangeText={(v) => setPField(idx, "coach", v)} />
          <TextField label="Seat / berth" value={p.seat_or_berth ?? ""} onChangeText={(v) => setPField(idx, "seat_or_berth", v)} />
          <TextField label="Status" value={p.status ?? ""} onChangeText={(v) => setPField(idx, "status", v)} />
        </View>
      ))}

      <View style={{ height: 8 }} />
      <Button title="Save" onPress={onSave} loading={save.isPending} />
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  content: { padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  section: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginVertical: 12,
  },
  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  verifiedText: { color: "#166534", fontSize: 13, fontWeight: "500" },
  passengerCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  passengerHeader: {
    fontWeight: "600",
    color: "#111827",
    marginBottom: 8,
  },
  empty: { color: "#6b7280" },
});
