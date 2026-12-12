import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = { style?: unknown; children?: React.ReactNode; [k: string]: unknown };

function MapView({ style, children }: Props) {
  return (
    <View style={[styles.map, style as never]}>
      <Text style={styles.title}>Map preview unavailable on web</Text>
      <Text style={styles.sub}>Use the mobile app for live map & check-in.</Text>
      <View style={styles.hidden}>{children}</View>
    </View>
  );
}

function Marker(_props: Props) { return null; }
function Circle(_props: Props) { return null; }
function Polyline(_props: Props) { return null; }
function UrlTile(_props: Props) { return null; }

export { MapView, Marker, Circle, Polyline, UrlTile };
export const PROVIDER_DEFAULT = undefined; // Not supported on web
export type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };

const styles = StyleSheet.create({
  map: { backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center', padding: 16 },
  title: { color: '#E2E8F0', fontWeight: '700', marginBottom: 4 },
  sub: { color: '#94A3B8', fontSize: 12, textAlign: 'center' },
  hidden: { display: 'none' },
});
