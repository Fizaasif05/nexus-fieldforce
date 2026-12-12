import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "../src/lib/auth";

export default function LoginScreen() {
  const { status, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === "authenticated") return <Redirect href="/(tabs)" />;
  if (status === "loading") {
    return <View style={styles.center}><ActivityIndicator color="#22C55E" /></View>;
  }

  async function onSubmit() {
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.inner}>
        <View style={styles.brand}>
          <View style={styles.logo}><Text style={styles.logoText}>N</Text></View>
          <Text style={styles.brandName}>Nexus FieldForce</Text>
          <Text style={styles.brandSub}>Agent App</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Sign in</Text>
          <Text style={styles.subtitle}>Use your field agent account.</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="agent@example.local"
            placeholderTextColor="#64748B"
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Password"
            placeholderTextColor="#64748B"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable style={[styles.button, busy && { opacity: 0.6 }]} onPress={onSubmit} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? "Signing in..." : "Sign in"}</Text>
          </Pressable>
        </View>
        <Text style={styles.footer}>Access token in memory · Refresh token in SecureStore</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B1220" },
  inner: { flex: 1, padding: 24, justifyContent: "center" },
  center: { flex: 1, backgroundColor: "#0B1220", alignItems: "center", justifyContent: "center" },
  brand: { alignItems: "center", marginBottom: 28 },
  logo: { width: 52, height: 52, borderRadius: 16, backgroundColor: "rgba(34,197,94,0.15)", borderColor: "rgba(34,197,94,0.35)", borderWidth: 1, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  logoText: { color: "#22C55E", fontWeight: "800", fontSize: 22 },
  brandName: { color: "#E2E8F0", fontSize: 24, fontWeight: "800" },
  brandSub: { color: "#94A3B8", fontSize: 13, marginTop: 4 },
  card: { backgroundColor: "#0F172A", borderColor: "rgba(148,163,184,0.18)", borderWidth: 1, borderRadius: 16, padding: 20 },
  title: { color: "#E2E8F0", fontSize: 22, fontWeight: "700" },
  subtitle: { color: "#94A3B8", fontSize: 13, marginTop: 4, marginBottom: 16 },
  label: { color: "#94A3B8", fontSize: 12, marginBottom: 6, marginTop: 10 },
  input: { backgroundColor: "#0B1220", borderColor: "rgba(148,163,184,0.18)", borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, color: "#E2E8F0", fontSize: 14 },
  error: { color: "#FCA5A5", fontSize: 12, marginTop: 10 },
  button: { marginTop: 18, backgroundColor: "#22C55E", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  buttonText: { color: "#052E16", fontWeight: "700", fontSize: 15 },
  footer: { color: "#64748B", fontSize: 11, textAlign: "center", marginTop: 16 },
});
