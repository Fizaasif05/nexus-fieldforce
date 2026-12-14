import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  TextInput,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo/router';
import {
  createOrder,
  getMyOrders,
  getTodayRoute,
  listShops,
  type Order,
  type Shop,
  type RoutePlan,
} from '../../src/lib/endpoints';
import { getApiErrorMessage } from '../../src/lib/api';
import { enqueue, isNetworkError, syncQueue } from '../../src/lib/offlineQueue';
import { useAuth } from '../../src/lib/auth';
import { tokens } from '@nexus/ui-tokens';

type CartItem = { sku: string; name: string; qty: string; unitPrice: string };

function todayIso() {
  return new Date().toISOString();
}

export default function OrdersScreen() {
  const { pendingSync } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [, setRoute] = useState<RoutePlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedShopId, setSelectedShopId] = useState<string>('');
  const [items, setItems] = useState<CartItem[]>([
    { sku: 'SKU-1', name: 'Sample Item', qty: '1', unitPrice: '10' },
  ]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [o, s, r] = await Promise.all([getMyOrders(), listShops(), getTodayRoute(todayIso())]);
      setOrders(o);
      setShops(s);
      setRoute(r);
      if (!selectedShopId) {
        const firstStop = r?.stops?.[0];
        const stopId =
          typeof firstStop?.shopId === 'object'
            ? (firstStop?.shopId as Shop)._id
            : (firstStop?.shopId as string | undefined);
        setSelectedShopId(stopId || s[0]?._id || '');
      }
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [selectedShopId]);

  const mostRecentOrder = useMemo(() => {
    if (!orders.length) return null;
    return [...orders].sort(
      (a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime(),
    )[0];
  }, [orders]);

  function updateItem(idx: number, key: keyof CartItem, value: string) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [key]: value } : it)));
  }
  function addItem() {
    setItems((prev) => [...prev, { sku: '', name: '', qty: '1', unitPrice: '0' }]);
  }
  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  async function submit() {
    if (!selectedShopId) {
      Alert.alert('Missing shop', 'Select a shop first.');
      return;
    }
    const normalized = items
      .map((i) => ({
        sku: i.sku.trim(),
        name: i.name.trim(),
        qty: Number(i.qty),
        unitPrice: Number(i.unitPrice),
      }))
      .filter((i) => i.sku && i.name && i.qty > 0 && i.unitPrice >= 0);
    if (normalized.length === 0) {
      Alert.alert('Invalid items', 'Add at least one valid item.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      try {
        await createOrder({ shopId: selectedShopId, items: normalized });
        Alert.alert('Order placed', 'Order was saved and total calculated on server.');
      } catch (err) {
        if (isNetworkError(err)) {
          await enqueue({ kind: 'order', payload: { shopId: selectedShopId, items: normalized } });
          Alert.alert('Saved offline', 'No connection. Order queued and will sync automatically.');
        } else {
          throw err;
        }
      }
      setItems([{ sku: 'SKU-1', name: 'Sample Item', qty: '1', unitPrice: '10' }]);
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  function handleReorder() {
    if (!mostRecentOrder) {
      Alert.alert('No orders', 'You have no previous orders to reorder.');
      return;
    }
    const items = mostRecentOrder.items.map((it) => ({
      sku: it.sku,
      name: it.name,
      qty: String(it.qty),
      unitPrice: String(it.unitPrice),
    }));
    setItems(items);
    Alert.alert(
      'Reorder',
      `Pre-filled ${items.length} item(s) from order #${mostRecentOrder._id.slice(-8)}.`,
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={load} tintColor={tokens.colors.primary} />
      }
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Orders</Text>
          <Text style={styles.subtitle}>Create an order (server calculates total).</Text>
        </View>
        {pendingSync > 0 && (
          <View style={styles.syncBadge}>
            <Text style={styles.syncText}>Pending {pendingSync}</Text>
          </View>
        )}
      </View>
      <View style={styles.headerActions}>
        <Pressable style={styles.reorderBtn} onPress={() => void handleReorder()}>
          <Text style={styles.reorderText}>Reorder Last Order</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.card}>
        <Text style={styles.label}>Shop</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {shops.map((s) => (
            <Pressable
              key={s._id}
              onPress={() => setSelectedShopId(s._id)}
              style={[styles.chip, selectedShopId === s._id && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, selectedShopId === s._id && styles.chipTextActive]}
                numberOfLines={1}
              >
                {s.name}
              </Text>
            </Pressable>
          ))}
          {shops.length === 0 ? <Text style={styles.muted}>No shops available.</Text> : null}
        </ScrollView>
        <Text style={[styles.label, { marginTop: 14 }]}>Items</Text>
        {items.map((it, idx) => (
          <View key={idx} style={styles.itemRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="SKU"
              placeholderTextColor={tokens.colors.muted}
              value={it.sku}
              onChangeText={(v) => updateItem(idx, 'sku', v)}
            />
            <TextInput
              style={[styles.input, { flex: 2 }]}
              placeholder="Name"
              placeholderTextColor={tokens.colors.muted}
              value={it.name}
              onChangeText={(v) => updateItem(idx, 'name', v)}
            />
            <TextInput
              style={[styles.input, { width: 56 }]}
              placeholder="Qty"
              placeholderTextColor={tokens.colors.muted}
              keyboardType="numeric"
              value={it.qty}
              onChangeText={(v) => updateItem(idx, 'qty', v)}
            />
            <TextInput
              style={[styles.input, { width: 72 }]}
              placeholder="Price"
              placeholderTextColor={tokens.colors.muted}
              keyboardType="decimal-pad"
              value={it.unitPrice}
              onChangeText={(v) => updateItem(idx, 'unitPrice', v)}
            />
            <Pressable onPress={() => removeItem(idx)} style={styles.removeBtn}>
              <Text style={styles.removeText}>x</Text>
            </Pressable>
          </View>
        ))}
        <View style={styles.rowBetween}>
          <Pressable onPress={addItem}>
            <Text style={styles.link}>+ Add item</Text>
          </Pressable>
          <Text style={styles.total}>Est. total: ${total.toFixed(2)}</Text>
        </View>
        <Pressable
          style={[styles.submit, submitting && { opacity: 0.6 }]}
          disabled={submitting}
          onPress={() => void submit()}
        >
          <Text style={styles.submitText}>{submitting ? 'Placing...' : 'Place order'}</Text>
        </Pressable>
        <Text style={styles.hint}>
          Offline-safe: if no connection, order is queued and synced automatically.
        </Text>
      </View>
      <Text style={styles.sectionTitle}>My recent orders</Text>
      {orders.map((o) => (
        <View key={o._id} style={styles.orderCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.orderId}>#{o._id.slice(-8)}</Text>
            <Text style={styles.orderAmount}>${Number(o.totalAmount).toFixed(2)}</Text>
          </View>
          <Text style={styles.muted}>
            {o.items?.length ?? 0} items · {o.status} · {new Date(o.placedAt).toLocaleString()}
          </Text>
        </View>
      ))}
      {!loading && orders.length === 0 ? <Text style={styles.muted}>No orders yet.</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: tokens.colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'flex-start',
  },
  title: { color: tokens.colors.text, fontSize: 24, fontWeight: '800' },
  subtitle: { color: tokens.colors.muted, fontSize: 13, marginTop: 4, marginBottom: 14 },
  syncBadge: {
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderColor: 'rgba(245,158,11,0.35)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  syncText: { color: '#FCD34D', fontSize: 11, fontWeight: '700' },
  error: { color: tokens.colors.danger, marginBottom: 10, fontSize: 12 },
  card: {
    backgroundColor: tokens.colors.card,
    borderColor: tokens.colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  label: { color: tokens.colors.muted, fontSize: 12, marginBottom: 8, fontWeight: '600' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: tokens.colors.surface,
    borderWidth: 1,
    borderColor: tokens.colors.border,
  },
  chipActive: { backgroundColor: 'rgba(124,92,255,0.12)', borderColor: 'rgba(124,92,255,0.35)' },
  chipText: { color: tokens.colors.muted, fontSize: 12, maxWidth: 160 },
  chipTextActive: { color: tokens.colors.primary },
  itemRow: { flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 8 },
  input: {
    backgroundColor: tokens.colors.bg,
    borderColor: tokens.colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 9,
    color: tokens.colors.text,
    fontSize: 12,
  },
  removeBtn: { width: 28, height: 36, alignItems: 'center', justifyContent: 'center' },
  removeText: { color: tokens.colors.muted, fontSize: 18 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  link: { color: tokens.colors.primary, fontSize: 13, fontWeight: '600' },
  total: { color: tokens.colors.text, fontSize: 13, fontWeight: '600' },
  submit: {
    marginTop: 14,
    backgroundColor: tokens.colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  reorderBtn: {
    marginTop: 8,
    backgroundColor: '#7C5CFF',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  reorderText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  headerActions: { flexDirection: 'row', justifyContent: 'flex-end' },
  hint: { color: tokens.colors.muted, fontSize: 11, marginTop: 10, lineHeight: 16 },
  sectionTitle: { color: tokens.colors.text, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  orderCard: {
    backgroundColor: tokens.colors.card,
    borderColor: tokens.colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  orderId: { color: tokens.colors.muted, fontSize: 12, fontFamily: 'monospace' },
  orderAmount: { color: tokens.colors.primary, fontSize: 15, fontWeight: '700' },
  muted: { color: tokens.colors.muted, fontSize: 12, marginTop: 4 },
});
