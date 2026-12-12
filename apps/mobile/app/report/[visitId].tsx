import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { submitVisitReport } from "../../src/lib/endpoints";
import { getApiErrorMessage } from "../../src/lib/api";

const OUTCOMES = ["Order Received", "Follow-up Needed", "Shop Closed", "Owner Unavailable"] as const;
const INTERESTS = ["😞", "😐", "🙂", "😍"] as const;
const STOCKS = ["Good Stock", "Low Stock", "Out of Stock"] as const;
const COMPETITORS = ["None", "Discount Running", "New Product"] as const;

type FormState = {
  outcome: string;
  interestLevel: string;
  stockStatus: string;
  competitorActivity: string;
  discussionSummary: string;
  ownerFeedback: string;
};

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function EmojiChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.emojiChip, selected && styles.emojiChipSelected]}>
      <Text style={styles.emoji}>{label}</Text>
    </Pressable>
  );
}

export default function VisitReportScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ visitId: string; shopName?: string; checkInAt?: string }>();
  const visitId = String(params.visitId || "");
  const shopName = String(params.shopName || "Al-Madina Pharmacy");
  const checkInAt = String(params.checkInAt || new Date().toISOString());

  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<FormState>({
    outcome: "",
    interestLevel: "",
    stockStatus: "",
    competitorActivity: "",
    discussionSummary: "",
    ownerFeedback: "",
  });

  const canSave = useMemo(() => !busy && !!visitId, [busy, visitId]);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((p) => ({ ...p, [k]: v }));

  async function onSave() {
    if (!visitId) { Alert.alert("Missing visit", "Visit ID not found. Please check in again."); return; }
    setBusy(true);
    try {
      await submitVisitReport(visitId, {
        outcome: form.outcome,
        interestLevel: form.interestLevel,
        stockStatus: form.stockStatus,
        competitorActivity: form.competitorActivity,
        discussionSummary: form.discussionSummary,
        ownerFeedback: form.ownerFeedback,
        checkOutAt: new Date().toISOString(),
        report: form.discussionSummary || form.ownerFeedback || form.outcome || "Visit report submitted",
      });
      Alert.alert("Saved", "Visit report saved successfully.");
      router.back();
    } catch (e) {
      Alert.alert("Could not save report", getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.kicker}>SMART VISIT REPORT</Text>
        <Text style={styles.title}>Visit Summary</Text>
        <Text style={styles.subtitle}>Capture the outcome in under a minute.</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <View style={styles.sectionDot} />
          <Text style={styles.sectionTitle}>A. Auto-filled</Text>
        </View>
        <View style={styles.shopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.labelMuted}>Shop</Text>
            <Text style={styles.shopName}>{shopName}</Text>
            <Text style={styles.meta}>{new Date(checkInAt).toLocaleString()}</Text>
          </View>
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark-circle" size={14} color="#22C55E" />
            <Text style={styles.verifiedText}>GPS Verified</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <View style={styles.sectionDot} />
          <Text style={styles.sectionTitle}>B. Quick Taps</Text>
        </View>

        <Text style={styles.fieldLabel}>Visit Outcome</Text>
        <View style={styles.chipWrap}>
          {OUTCOMES.map((o) => <Chip key={o} label={o} selected={form.outcome === o} onPress={() => set("outcome", o)} />)}
        </View>

        <Text style={styles.fieldLabel}>Interest Level</Text>
        <View style={styles.emojiRow}>
          {INTERESTS.map((e) => <EmojiChip key={e} label={e} selected={form.interestLevel === e} onPress={() => set("interestLevel", e)} />)}
        </View>

        <Text style={styles.fieldLabel}>Stock Status</Text>
        <View style={styles.chipWrap}>
          {STOCKS.map((s) => <Chip key={s} label={s} selected={form.stockStatus === s} onPress={() => set("stockStatus", s)} />)}
        </View>

        <Text style={styles.fieldLabel}>Competitor Activity</Text>
        <View style={styles.chipWrap}>
          {COMPETITORS.map((c) => <Chip key={c} label={c} selected={form.competitorActivity === c} onPress={() => set("competitorActivity", c)} />)}
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <View style={styles.sectionDot} />
          <Text style={styles.sectionTitle}>C. Notes</Text>
        </View>

        <Text style={styles.fieldLabel}>Discussion Summary</Text>
        <TextInput
          style={styles.input}
          multiline
          value={form.discussionSummary}
          onChangeText={(v) => set("discussionSummary", v)}
          placeholder="What was discussed with the shop owner?"
          placeholderTextColor="#64748B"
        />

        <Text style={styles.fieldLabel}>Owner Feedback</Text>
        <TextInput
          style={styles.input}
          multiline
          value={form.ownerFeedback}
          onChangeText={(v) => set("ownerFeedback", v)}
          placeholder="Any feedback, concerns, or requests..."
          placeholderTextColor="#64748B"
        />
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <View style={styles.sectionDot} />
          <Text style={styles.sectionTitle}>D. Submit</Text>
        </View>
        <Text style={styles.submitHint}>Review your quick selections and save the visit report.</Text>
        <Pressable
          onPress={() => void onSave()}
          disabled={!canSave}
          style={({ pressed }) => [styles.saveBtn, !canSave && styles.saveBtnDisabled, pressed && canSave && { opacity: 0.92, transform: [{ scale: 0.995 }] }]}
        >
          <Ionicons name="save-outline" size={18} color="#052E16" />
          <Text style={styles.saveBtnText}>{busy ? "Saving..." : "Save Report"}</Text>
        </Pressable>
        <Text style={styles.voiceNote}>Voice input requires APK build (not available in Expo Go).</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#08101D" },
  content: { padding: 16, paddingBottom: 36 },
  header: { marginBottom: 14, paddingTop: 4 },
  kicker: { color: "#22C55E", fontSize: 11, fontWeight: "800", letterSpacing: 1.1, marginBottom: 6 },
  title: { color: "#F8FAFC", fontSize: 28, fontWeight: "800" },
  subtitle: { color: "#94A3B8", fontSize: 13, marginTop: 4 },
  card: {
    backgroundColor: "#0F172A",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.14)",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  sectionDot: { width: 8, height: 8, borderRadius: 99, backgroundColor: "#22C55E" },
  sectionTitle: { color: "#E2E8F0", fontSize: 14, fontWeight: "700" },
  shopRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  labelMuted: { color: "#94A3B8", fontSize: 11, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  shopName: { color: "#F8FAFC", fontSize: 20, fontWeight: "800" },
  meta: { color: "#94A3B8", fontSize: 12, marginTop: 6 },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(34,197,94,0.12)",
    borderColor: "rgba(34,197,94,0.28)",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
  },
  verifiedText: { color: "#86EFAC", fontSize: 11, fontWeight: "700" },
  fieldLabel: { color: "#CBD5E1", fontSize: 13, fontWeight: "600", marginBottom: 10, marginTop: 4 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#111C2F",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.16)",
  },
  chipSelected: {
    backgroundColor: "rgba(34,197,94,0.16)",
    borderColor: "#22C55E",
    shadowColor: "#22C55E",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  chipText: { color: "#CBD5E1", fontSize: 13, fontWeight: "600" },
  chipTextSelected: { color: "#86EFAC" },
  emojiRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  emojiChip: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: "#111C2F",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  emojiChipSelected: { backgroundColor: "rgba(34,197,94,0.16)", borderColor: "#22C55E", transform: [{ scale: 1.03 }] },
  emoji: { fontSize: 24 },
  input: {
    backgroundColor: "#0B1324",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.16)",
    borderRadius: 14,
    padding: 14,
    paddingTop: 14,
    minHeight: 110,
    color: "#E2E8F0",
    fontSize: 14,
    lineHeight: 20,
    textAlignVertical: "top",
    marginBottom: 14,
  },
  submitHint: { color: "#94A3B8", fontSize: 12, lineHeight: 18, marginBottom: 14 },
  saveBtn: {
    backgroundColor: "#22C55E",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: "#052E16", fontSize: 16, fontWeight: "800" },
  voiceNote: { color: "#64748B", fontSize: 11, marginTop: 12, textAlign: "center" },
});

