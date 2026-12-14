import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/lib/auth';
import { tokens } from '@nexus/ui-tokens';

export default function ProfileScreen() {
  const { user, logout } = useAuth();

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={28} color={tokens.colors.primary} />
        </View>
        <Text style={styles.name}>{user?.name || 'Field Agent'}</Text>
        <Text style={styles.meta}>{user?.email || 'Not signed in'}</Text>
        <Text style={styles.role}>{user?.role || 'agent'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <Row label="Phone" value={user?.phone || '—'} />
        <Row label="Distributor" value={user?.distributorId ? user.distributorId.slice(-8) : '—'} />
        <Row label="Status" value={user?.isActive ? 'Active' : 'Inactive'} />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>APP</Text>
        <Row label="Version" value="0.1.0 (Phase 5)" />
        <Row label="Environment" value="Local development" />
      </View>

      <Pressable style={styles.logoutBtn} onPress={() => void logout()}>
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: tokens.colors.bg, padding: 20 },
  card: {
    backgroundColor: tokens.colors.card,
    borderColor: tokens.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(124,92,255,0.1)',
    borderColor: 'rgba(124,92,255,0.25)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: { color: tokens.colors.text, fontSize: 18, fontWeight: '700' },
  meta: { color: tokens.colors.muted, fontSize: 13, marginTop: 4 },
  role: {
    color: tokens.colors.primary,
    fontSize: 12,
    marginTop: 6,
    textTransform: 'capitalize',
    fontWeight: '600',
  },
  sectionLabel: {
    alignSelf: 'flex-start',
    color: tokens.colors.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  row: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopColor: 'rgba(148,163,184,0.1)',
    borderTopWidth: 1,
  },
  rowLabel: { color: tokens.colors.muted, fontSize: 13 },
  rowValue: { color: tokens.colors.text, fontSize: 13 },
  logoutBtn: {
    marginTop: 8,
    backgroundColor: 'rgba(239,68,68,0.08)',
    borderColor: 'rgba(239,68,68,0.25)',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: tokens.colors.danger, fontSize: 14, fontWeight: '600' },
});
