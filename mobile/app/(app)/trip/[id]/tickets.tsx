import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button } from "../../../../components/Button";
import { StatusChip } from "../../../../components/StatusChip";
import { useTickets, useUploads } from "../../../../lib/queries";
import { pickAndUploadPdfs } from "../../../../lib/upload";

export default function Tickets() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tripId = id!;
  const uploads = useUploads(tripId);
  const tickets = useTickets(tripId);
  const [uploading, setUploading] = useState(false);

  const onUpload = async () => {
    setUploading(true);
    try {
      const results = await pickAndUploadPdfs(tripId);
      uploads.refetch();
      tickets.refetch();
      const failed = results.filter((r) => !r.ok);
      if (failed.length) {
        Alert.alert(
          "Some uploads failed",
          failed.map((f) => `${f.fileName}: ${f.error ?? "?"}`).join("\n"),
        );
      }
    } catch (e) {
      Alert.alert("Upload failed", (e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  if (uploads.isLoading || tickets.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={tickets.data ?? []}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={tickets.isRefetching}
            onRefresh={() => {
              uploads.refetch();
              tickets.refetch();
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Uploads</Text>
            {(uploads.data ?? []).length === 0 ? (
              <Text style={styles.empty}>No uploads yet.</Text>
            ) : (
              uploads.data!.map((u) => (
                <View key={u.id} style={styles.uploadRow}>
                  <Text style={styles.uploadName} numberOfLines={1}>
                    {u.file_name}
                  </Text>
                  <StatusChip status={u.parse_status} />
                </View>
              ))
            )}
            <View style={{ height: 16 }} />
            <Text style={styles.sectionTitle}>Parsed tickets</Text>
            {(tickets.data ?? []).length === 0 && (
              <Text style={styles.empty}>
                No tickets parsed yet. Upload a PDF to get started.
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <Link
            href={`/trip/${tripId}/ticket/${item.id}`}
            asChild
          >
            <Pressable style={styles.card}>
              <Text style={styles.cardTitle}>
                {item.train_number ?? "?"} {item.train_name ?? ""}
              </Text>
              <Text style={styles.cardSub}>
                {item.source_station ?? "?"} → {item.destination_station ?? "?"}
              </Text>
              {item.pnr && <Text style={styles.cardMeta}>PNR {item.pnr}</Text>}
              {!item.is_user_verified && (
                <Text style={styles.unverified}>Tap to review</Text>
              )}
            </Pressable>
          </Link>
        )}
      />
      <View style={styles.footer}>
        <Button
          title="Upload PDF tickets"
          onPress={onUpload}
          loading={uploading}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { padding: 16, paddingBottom: 8 },
  section: { marginBottom: 8 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  uploadRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    gap: 12,
  },
  uploadName: { flex: 1, color: "#111827" },
  empty: { color: "#6b7280", paddingVertical: 4 },
  card: {
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  cardTitle: { fontSize: 16, fontWeight: "600", color: "#111827" },
  cardSub: { color: "#374151", marginTop: 4 },
  cardMeta: { color: "#6b7280", marginTop: 2, fontSize: 13 },
  unverified: { marginTop: 6, color: "#92400e", fontSize: 12, fontWeight: "500" },
  footer: { padding: 16, backgroundColor: "#f9fafb" },
});
