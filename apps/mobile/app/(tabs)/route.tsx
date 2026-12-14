import { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
  Dimensions,
  TextInput,
  Linking,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo/router';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import {
  MapView,
  Marker,
  Circle,
  Polyline,
  UrlTile,
  PROVIDER_DEFAULT,
} from '../../components/MapView';
import ConfettiCannon from 'react-native-confetti-cannon';
import {
  getTodayRoute,
  createVisitCheckin,
  uploadSelfie,
  type RoutePlan,
  type Shop,
} from '../../src/lib/endpoints';
import { apiPost, getApiErrorMessage } from '../../src/lib/api';
import { enqueue, isNetworkError, syncQueue, type QueueItem } from '../../src/lib/offlineQueue';
import { useAuth } from '../../src/lib/auth';
import { tokens } from '@nexus/ui-tokens';

function todayIso() {
  return new Date().toISOString();
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) / 1;
  return R * c;
}

type StopRow = { shopId: string; order: number; status: string; shop?: Shop };

export default function RouteScreen() {
  const router = useRouter();
  const { pendingSync, user } = useAuth();
  const [route, setRoute] = useState<RoutePlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [myPos, setMyPos] = useState<{ latitude: number; longitude: number } | null>(null);
  const [reportVisitId, setReportVisitId] = useState<string | null>(null);
  const [reportShopName, setReportShopName] = useState<string>('');
  const [reportCheckInAt, setReportCheckInAt] = useState<string>('');
  const [reportText, setReportText] = useState<string>('');
  const [reportBusy, setReportBusy] = useState(false);
  const confettiRef = useRef<ConfettiCannon>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      setRoute(await getTodayRoute(todayIso()));
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setMyPos({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      } else {
        setMessage('Location permission is needed to show your position on the map.');
      }
    } catch (e) {
      setMessage(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      void syncQueue();
    }, [load]),
  );

  const stops: StopRow[] = useMemo(() => {
    return (route?.stops ?? [])
      .map((s) => {
        const shopObj = typeof s.shopId === 'object' ? (s.shopId as Shop) : undefined;
        const id = typeof s.shopId === 'object' ? (s.shopId as Shop)._id : String(s.shopId);
        return { shopId: id, order: s.order, status: s.status, shop: shopObj };
      })
      .sort((a, b) => a.order - b.order);
  }, [route]);

  const pendingStopsWithDistance = useMemo(() => {
    if (!myPos) return { stops: [], nearestIdx: -1 };
    const pending = stops.filter((s) => s.status !== 'visited' && s.shop?.location?.coordinates);
    const withDist = pending.map((s) => {
      const c = s.shop!.location!.coordinates;
      const dist = haversineKm(myPos.latitude, myPos.longitude, c[0], c[1]);
      return { ...s, distance: dist };
    });
    const sorted = withDist.sort((a, b) => a.distance - b.distance);
    const nearestIdx = sorted.length > 0 ? 0 : -1;
    return { stops: sorted, nearestIdx, nearest: sorted[0] };
  }, [myPos, stops]);

  const mapRegion = useMemo(() => {
    const first = stops.find((s) => s.shop?.location?.coordinates)?.shop?.location.coordinates;
    const lat = myPos?.latitude ?? (first ? first[1] : 30.0444);
    const lng = myPos?.longitude ?? (first ? first[0] : 31.2357);
    return { latitude: lat, longitude: lng, latitudeDelta: 0.05, longitudeDelta: 0.05 };
  }, [stops, myPos]);

  const routeLine = useMemo(() => {
    const pts: { latitude: number; longitude: number }[] = [];
    if (myPos) pts.push(myPos);
    for (const s of stops) {
      const c = s.shop?.location?.coordinates;
      if (!c) continue;
      if (s.status === 'visited') continue;
      pts.push({ latitude: c[1], longitude: c[0] });
    }
    return pts;
  }, [myPos, stops]);

  async function doCheckIn(stop: StopRow) {
    setCheckingInId(stop.shopId);
    setMessage(null);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted')
        throw new Error('Location permission is required for check-in.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setMyPos({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      const isMock = (pos as unknown as { mocked?: boolean }).mocked === true;
      if (isMock) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert(
          'Mock location detected',
          'Mock location is not allowed. Check-in was blocked.',
        );
        throw new Error('Mock location detected. Check-in blocked.');
      }

      let selfieUrl: string | undefined;
      const camPerm = await ImagePicker.requestCameraPermissionsAsync();
      if (camPerm.status === 'granted') {
        const shot = await ImagePicker.launchCameraAsync({
          quality: 0.5,
          cameraType: ImagePicker.CameraType.front,
        });
        if (!shot.canceled && shot.assets[0]?.uri) selfieUrl = shot.assets[0].uri;
      }

      const payload = {
        shopId: stop.shopId,
        routeId: route?._id,
        location: {
          type: 'Point' as const,
          coordinates: [pos.coords.longitude, pos.coords.latitude] as [number, number],
        },
        gpsAccuracyMeters: pos.coords.accuracy ?? undefined,
        isMockLocation: false,
        deviceInfo: 'expo-mobile',
      };

      try {
        const visit = await createVisitCheckin(payload);
        if (selfieUrl) {
          try {
            await uploadSelfie(selfieUrl);
          } catch {
            /* non-blocking */
          }
        }
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        confettiRef.current?.start();
        setMessage(`Checked in at ${stop.shop?.name || 'shop'}.`);
        setReportVisitId(visit._id);
        setReportShopName(stop.shop?.name || 'shop');
        setReportCheckInAt(visit.checkInAt || new Date().toISOString());
        setReportText('');
      } catch (err) {
        if (isNetworkError(err)) {
          await enqueue({ kind: 'checkin', payload, selfieUrl: selfieUrl } as Omit<
            QueueItem,
            'id' | 'createdAt'
          >);
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setMessage('No connection. Check-in saved offline and will sync automatically.');
        } else {
          throw err;
        }
      }
      await load();
    } catch (e) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      const status = (e as { response?: { status?: number } })?.response?.status;
      if (status === 400) {
        Alert.alert('Check-in Failed', 'You must be within 100 meters of the shop.');
      }
      setMessage(getApiErrorMessage(e));
    } finally {
      setCheckingInId(null);
    }
  }

  async function submitReport() {
    if (!reportVisitId || !reportText.trim()) return;
    setReportBusy(true);
    try {
      await apiPost(`/visits/${reportVisitId}/report`, { report: reportText.trim() });
      setMessage('Visit report saved.');
      setReportVisitId(null);
      setReportText('');
    } catch (e) {
      setMessage(getApiErrorMessage(e));
    } finally {
      setReportBusy(false);
    }
  }

  async function voiceToText() {
    try {
      const mod = (await import('@react-native-voice/voice').catch(() => null)) as {
        default?: {
          start: (l: string) => Promise<void>;
          onSpeechResults?: (e: { value?: string[] }) => void;
        };
      } | null;
      const Voice = mod?.default;
      if (!Voice) throw new Error('Voice module unavailable');
      Voice.onSpeechResults = (e: { value?: string[] }) => {
        const t = e.value?.[0];
        if (t) setReportText((prev) => (prev ? `${prev} ${t}` : t));
      };
      await Voice.start('en-US');
      setMessage('Listening... speak your visit report.');
    } catch {
      Alert.alert(
        'Voice input unavailable',
        'Speech recognition requires a dev build/native module. You can type the report for now.',
      );
    }
  }

  async function openNavigation(stop: StopRow) {
    const c = stop.shop?.location?.coordinates;
    if (!c) {
      Alert.alert('Location missing', 'This shop has no coordinates yet.');
      return;
    }
    const lat = c[1];
    const lng = c[0];
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    const ok = await Linking.canOpenURL(url);
    if (!ok) {
      Alert.alert('Cannot open maps', url);
      return;
    }
    await Linking.openURL(url);
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={load} tintColor={tokens.colors.primary} />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Today's route</Text>
            <Text style={styles.subtitle}>Geofence check-in (100m). Mock location blocked.</Text>
          </View>
          {pendingSync > 0 ? (
            <View style={styles.syncBadge}>
              <Text style={styles.syncText}>Pending {pendingSync}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.mapWrap}>
          <MapView
            style={styles.map}
            provider={PROVIDER_DEFAULT}
            mapType="none"
            initialRegion={mapRegion}
            region={
              myPos
                ? { ...mapRegion, latitude: myPos.latitude, longitude: myPos.longitude }
                : undefined
            }
            showsUserLocation
            showsMyLocationButton
          >
            <UrlTile
              urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              maximumZ={19}
              flipY={false}
            />
            {myPos ? (
              <Marker
                coordinate={myPos}
                title="You"
                description="Current location"
                anchor={{ x: 0.5, y: 0.5 }}
              >
                <View style={styles.meDotOuter}>
                  <View style={styles.meDotInner} />
                </View>
              </Marker>
            ) : null}
            {stops.map((s) => {
              const coords = s.shop?.location?.coordinates;
              if (!coords) return null;
              return (
                <Marker
                  key={s.shopId}
                  coordinate={{ latitude: coords[1], longitude: coords[0] }}
                  title={s.shop?.name}
                  description={s.shop?.address}
                  pinColor={s.status === 'visited' ? tokens.colors.success : tokens.colors.warning}
                />
              );
            })}
            {stops.map((s) => {
              const coords = s.shop?.location?.coordinates;
              if (!coords) return null;
              return (
                <Circle
                  key={`c-${s.shopId}`}
                  center={{ latitude: coords[1], longitude: coords[0] }}
                  radius={100}
                  strokeColor="rgba(124,92,255,0.35)"
                  fillColor="rgba(124,92,255,0.08)"
                />
              );
            })}
            {routeLine.length >= 2 ? (
              <Polyline coordinates={routeLine} strokeColor="#7C5CFF" strokeWidth={3} />
            ) : null}
          </MapView>
        </View>

        {message ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{message}</Text>
          </View>
        ) : null}

        {reportVisitId ? (
          <View style={styles.reportCard}>
            <Text style={styles.reportTitle}>Visit report - {reportShopName}</Text>
            <Text style={{ color: tokens.colors.muted, fontSize: 12, marginBottom: 10 }}>
              Check-in saved. Add a quick summary or open the full smart report.
            </Text>
            <TextInput
              style={styles.reportInput}
              placeholder="Type visit notes..."
              placeholderTextColor={tokens.colors.muted}
              value={reportText}
              onChangeText={setReportText}
              multiline
            />
            <View style={styles.reportActions}>
              <Pressable style={styles.micBtn} onPress={() => void voiceToText()}>
                <Ionicons name="mic" size={16} color={tokens.colors.primary} />
                <Text style={styles.micText}>Voice to text</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, reportBusy && { opacity: 0.6 }]}
                disabled={reportBusy}
                onPress={() => void submitReport()}
              >
                <Text style={styles.saveBtnText}>
                  {reportBusy ? 'Saving...' : 'Save quick note'}
                </Text>
              </Pressable>
            </View>
            <Pressable
              style={[
                styles.saveBtn,
                { marginTop: 10, alignSelf: 'stretch', alignItems: 'center' },
              ]}
              onPress={() =>
                router.push({
                  pathname: '/report/[visitId]' as any,
                  params: {
                    visitId: reportVisitId,
                    shopName: reportShopName,
                    agentName: user?.name || 'Agent',
                    checkInAt: reportCheckInAt || new Date().toISOString(),
                  },
                })
              }
            >
              <Text style={styles.saveBtnText}>Submit Visit Report</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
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
  title: { color: tokens.colors.text, fontSize: 24, fontWeight: '800', marginBottom: 4 },
  subtitle: { color: tokens.colors.muted, fontSize: 13, marginBottom: 12, lineHeight: 18 },
  syncBadge: {
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderColor: 'rgba(245,158,11,0.35)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  syncText: { color: '#FCD34D', fontSize: 11, fontWeight: '700' },
  mapWrap: {
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: tokens.colors.border,
    marginBottom: 12,
  },
  map: { flex: 1 },
  meDotOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(124,92,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(124,92,255,0.8)',
  },
  meDotInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#7C5CFF' },
  notice: {
    backgroundColor: 'rgba(124,92,255,0.08)',
    borderColor: 'rgba(124,92,255,0.25)',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  noticeText: { color: '#C8E6FF', fontSize: 12 },
  reportCard: {
    backgroundColor: tokens.colors.card,
    borderColor: tokens.colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  reportTitle: { color: tokens.colors.text, fontSize: 14, fontWeight: '700', marginBottom: 10 },
  reportInput: {
    backgroundColor: tokens.colors.bg,
    borderColor: tokens.colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    color: tokens.colors.text,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  reportActions: { flexDirection: 'row', gap: 10, marginTop: 10, alignItems: 'center' },
  micBtn: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(124,92,255,0.25)',
    backgroundColor: 'rgba(124,92,255,0.08)',
  },
  micText: { color: '#C8EFF', fontSize: 12, fontWeight: '600' },
  saveBtn: {
    marginLeft: 'auto',
    backgroundColor: tokens.colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  btn: {
    marginTop: 12,
    backgroundColor: tokens.colors.primary,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnFlex: { flex: 1, marginTop: 0 },
  btnDisabled: { backgroundColor: 'rgba(148,163,184,0.15)' },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
  empty: {
    alignItems: 'center',
    padding: 28,
    backgroundColor: tokens.colors.card,
    borderRadius: 16,
    borderColor: tokens.colors.border,
    borderWidth: 1,
  },
  emptyTitle: { color: tokens.colors.text, fontSize: 16, fontWeight: '700', marginTop: 10 },
  emptyText: {
    color: tokens.colors.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  badgePending: { backgroundColor: 'rgba(124,92,255,0.1)', borderColor: 'rgba(124,92,255,0.25)' },
  badgeDone: { backgroundColor: 'rgba(124,92,255,0.2)', borderColor: 'rgba(124,92,255,0.4)' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  badgeTextPending: { color: tokens.colors.primary },
  badgeTextDone: { color: '#C8E6FF' },
  badgeTextNearest: { color: '#FFFFFF', fontWeight: '700' },
  badgeNearest: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 4,
  },
  shopName: { color: tokens.colors.text, fontSize: 16, fontWeight: '700' },
  shopAddr: { color: tokens.colors.muted, fontSize: 12, marginTop: 2 },
  status: { color: tokens.colors.muted, fontSize: 11, marginTop: 6, textTransform: 'capitalize' },
  cardActions: { flexDirection: 'row', gap: 10, marginTop: 12, alignItems: 'center' },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(124,92,255,0.35)',
    backgroundColor: 'rgba(124,92,255,0.10)',
  },
  navBtnText: { color: '#C8E6FF', fontWeight: '700', fontSize: 13 },
});
