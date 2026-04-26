import { Redirect } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "../components/Button";
import { useAuth } from "../lib/auth";

export default function Login() {
  const { session, signInWithGoogle } = useAuth();
  if (session) return <Redirect href="/trips" />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Trip Planner</Text>
        <Text style={styles.subtitle}>
          Sign in to manage your trips and train tickets.
        </Text>
        <Button title="Continue with Google" onPress={signInWithGoogle} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 16,
  },
  title: { fontSize: 32, fontWeight: "700", color: "#111827" },
  subtitle: { fontSize: 16, color: "#4b5563", marginBottom: 16 },
});
