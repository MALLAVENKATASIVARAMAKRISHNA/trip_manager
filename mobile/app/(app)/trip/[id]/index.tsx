import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Button } from "../../../../components/Button";
import { useTrip } from "../../../../lib/queries";

export default function TripDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: trip, isLoading } = useTrip(id!);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }
  if (!trip) {
    return (
      <View style={styles.center}>
        <Text>Trip not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{trip.title}</Text>
        {(trip.source || trip.destination) && (
          <Text style={styles.sub}>
            {trip.source ?? "?"} → {trip.destination ?? "?"}
          </Text>
        )}
        {(trip.start_date || trip.end_date) && (
          <Text style={styles.sub}>
            {trip.start_date ?? "?"} – {trip.end_date ?? "?"}
          </Text>
        )}
      </View>

      <View style={styles.actions}>
        <Button
          title="Train Tickets"
          onPress={() => router.push(`/trip/${id}/tickets`)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    padding: 16,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  title: { fontSize: 22, fontWeight: "700", color: "#111827" },
  sub: { color: "#4b5563", marginTop: 4 },
  actions: { padding: 16, gap: 8 },
});
