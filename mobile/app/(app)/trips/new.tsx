import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

import { Button } from "../../../components/Button";
import { TextField } from "../../../components/TextField";
import { useCreateTrip } from "../../../lib/queries";

export default function NewTrip() {
  const router = useRouter();
  const create = useCreateTrip();

  const [title, setTitle] = useState("");
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const submit = async () => {
    if (!title.trim()) {
      Alert.alert("Title required", "Give the trip a short title.");
      return;
    }
    try {
      const trip = await create.mutateAsync({
        title: title.trim(),
        source: source.trim() || null,
        destination: destination.trim() || null,
        start_date: startDate.trim() || null,
        end_date: endDate.trim() || null,
      });
      router.replace(`/trip/${trip.id}`);
    } catch (e) {
      Alert.alert("Could not create trip", (e as Error).message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TextField
        label="Title"
        placeholder="e.g. Delhi → Howrah, Feb 2026"
        value={title}
        onChangeText={setTitle}
        autoFocus
      />
      <TextField
        label="Source"
        placeholder="New Delhi"
        value={source}
        onChangeText={setSource}
      />
      <TextField
        label="Destination"
        placeholder="Howrah"
        value={destination}
        onChangeText={setDestination}
      />
      <TextField
        label="Start date (YYYY-MM-DD)"
        placeholder="2026-02-15"
        value={startDate}
        onChangeText={setStartDate}
        autoCapitalize="none"
      />
      <TextField
        label="End date (YYYY-MM-DD)"
        placeholder="2026-02-20"
        value={endDate}
        onChangeText={setEndDate}
        autoCapitalize="none"
      />
      <View style={{ height: 8 }} />
      <Button title="Create trip" onPress={submit} loading={create.isPending} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  content: { padding: 16 },
});
