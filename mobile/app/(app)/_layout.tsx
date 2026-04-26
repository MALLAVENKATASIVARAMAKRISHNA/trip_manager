import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useAuth } from "../../lib/auth";

export default function AppLayout() {
  const { session, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }
  if (!session) return <Redirect href="/login" />;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#f9fafb" },
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      <Stack.Screen name="trips/index" options={{ title: "Trips" }} />
      <Stack.Screen name="trips/new" options={{ title: "New Trip" }} />
      <Stack.Screen name="trip/[id]/index" options={{ title: "Trip" }} />
      <Stack.Screen name="trip/[id]/tickets" options={{ title: "Train Tickets" }} />
      <Stack.Screen
        name="trip/[id]/ticket/[ticketId]"
        options={{ title: "Edit Ticket" }}
      />
    </Stack>
  );
}
