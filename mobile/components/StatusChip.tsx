import { StyleSheet, Text, View } from "react-native";

import type { ParseStatus } from "../lib/types";

const COLORS: Record<ParseStatus, { bg: string; fg: string; label: string }> = {
  pending: { bg: "#e5e7eb", fg: "#374151", label: "Pending" },
  processing: { bg: "#dbeafe", fg: "#1e40af", label: "Processing" },
  success: { bg: "#dcfce7", fg: "#166534", label: "Parsed" },
  partial: { bg: "#fef3c7", fg: "#92400e", label: "Partial" },
  failed: { bg: "#fee2e2", fg: "#991b1b", label: "Failed" },
  unsupported: { bg: "#fde68a", fg: "#92400e", label: "Unsupported" },
};

export function StatusChip({ status }: { status: ParseStatus }) {
  const c = COLORS[status];
  return (
    <View style={[styles.chip, { backgroundColor: c.bg }]}>
      <Text style={[styles.label, { color: c.fg }]}>{c.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  label: { fontSize: 12, fontWeight: "600" },
});
