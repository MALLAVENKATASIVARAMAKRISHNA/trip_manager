import { Link, useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button } from "../../../components/Button";
import { useAuth } from "../../../lib/auth";
import { useTrips } from "../../../lib/queries";

export default function TripsList() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { data, isLoading, isRefetching, refetch } = useTrips();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={data ?? []}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No trips yet</Text>
            <Text style={styles.emptyText}>
              Create your first trip to start managing tickets.
            </Text>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }
        renderItem={({ item }) => (
          <Link href={`/trip/${item.id}`} asChild>
            <Pressable style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {(item.source || item.destination) && (
                <Text style={styles.cardSub}>
                  {item.source ?? "?"} → {item.destination ?? "?"}
                </Text>
              )}
            </Pressable>
          </Link>
        )}
      />
      <View style={styles.footer}>
        <Button title="New trip" onPress={() => router.push("/trips/new")} />
        <View style={{ height: 8 }} />
        <Button title="Sign out" variant="secondary" onPress={signOut} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { padding: 16, paddingBottom: 8 },
  empty: { padding: 32, alignItems: "center", gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: "600", color: "#111827" },
  emptyText: { color: "#4b5563", textAlign: "center" },
  card: {
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  cardTitle: { fontSize: 17, fontWeight: "600", color: "#111827" },
  cardSub: { color: "#4b5563", marginTop: 4 },
  footer: { padding: 16, gap: 0, backgroundColor: "#f9fafb" },
});
