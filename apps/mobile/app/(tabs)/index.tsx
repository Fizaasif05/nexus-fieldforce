import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useFocusEffect, Link } from 'expo-router';
import { useAuth } from '../../src/lib/auth';
import { getTodayRoute, type RoutePlan } from '../../src/lib/endpoints';
import { ProgressRing } from '../../src/components/ProgressRing';
import { tokens } from '@nexus/ui-tokens';

function todayIso() {
  return new Date().toISOString();
}

export default function HomeScreen() {
  const { user, pendingSync } = useAuth();
  const [route, setRoute] = useState<RoutePlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await getTodayRoute(todayIso());
      setRoute(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load route');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const stops = route?.stops ?? [];
  const visited = stops.filter((s) => s.status === 'visited').length;
  const next = stops.find((s) => s.status === 'pending');
  const nextName = typeof next?.shopId === 'object' ? next?.shopId?.name : next?.shopId;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={load} tintColor={tokens.colors.primary} />
      }
    >
      <View style={styles.headerRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>FIELD AGENT</Text>
        </View>
        {pendingSync > 0 ? (
          <View style={styles.syncBadge}>
            <Text style={styles.syncText}>Sync pending: {pendingSync}</Text>
          </View>
        ) : (
          <View style={styles.syncOk}>
            <Text style={styles.syncOkText}>Synced</Text>
          </View>
        )}
      </View>
      <Text style={styles.title}>Good day, {user?.name?.split(' ')[0] || 'Agent'}</Text>
      <Text style={styles.subtitle}>Your route and check-ins for today.</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.cardCenter}>
        <Text style={styles.cardLabel}>ROUTE PROGRESS</Text>
        <ProgressRing done={visited} total={stops.length} strokeColor={tokens.colors.primary} />
        <Text style={styles.cardHint}>
          {route ? "Live progress for today's assigned route." : 'No route assigned for today.'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>NEXT STOP</Text>
        <Text style={styles.nextText}>
          {nextName || (route ? 'All stops completed' : 'No route assigned yet.')}
        </Text>
        {next ? <Text style={styles.cardHint}>Open Route tab to check in.</Text> : null}
      </View>

      <Link href="/(tabs)/route" asChild>
        <Pressable style={styles.cta}>
          <Text style={styles.ctaText}>Open today's route</Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: tokens.colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(17,19,24,0.12)',
    borderColor: 'rgba(124,92,255,0.3)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { color: tokens.colors.primary, fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  syncBadge: {
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderColor: 'rgba(245,158,11,0.35)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  syncText: { color: '#FCD34D', fontSize: 10, fontWeight: '700' },
  syncOk: {
    backgroundColor: 'rgba(34,197,94,0.08)',
    borderColor: 'rgba(34,197,94,0.2)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  syncOkText: { color: '#86EFAC', fontSize: 10, fontWeight: '700' },
  title: { color: tokens.colors.text, fontSize: 28, fontWeight: '800', marginBottom: 6 },
  subtitle: { color: tokens.colors.muted, fontSize: 14, lineHeight: 20, marginBottom: 20 },
  card: {
    backgroundColor: tokens.colors.card,
    borderColor: tokens.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  cardCenter: {
    backgroundColor: tokens.colors.card,
    borderColor: tokens.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    alignItems: 'center',
  },
  cardLabel: {
    color: tokens.colors.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  cardHint: {
    color: tokens.colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10,
    textAlign: 'center',
  },
  nextText: { color: tokens.colors.text, fontSize: 18, fontWeight: '600' },
  cta: {
    marginTop: 8,
    backgroundColor: tokens.colors.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  error: { color: tokens.colors.danger, marginBottom: 12, fontSize: 13 },
});
