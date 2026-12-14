import React, { useEffect, useRef } from 'react';
import { Animated, View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { tokens } from '@nexus/ui-tokens';

type CircleProps = React.ComponentProps<typeof Circle>;

const CircleWithoutCollapsable = React.forwardRef<React.ElementRef<typeof Circle>, CircleProps>(
  function CircleWithoutCollapsable(props, ref) {
    const clean = { ...(props as CircleProps & { collapsable?: boolean }) };
    delete clean.collapsable;
    return <Circle {...clean} ref={ref} />;
  },
);

export function ProgressRing({
  done,
  total,
  size = 140,
  stroke = 12,
}: {
  done: number;
  total: number;
  size?: number;
  stroke?: number;
}) {
  const pct = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, { toValue: pct, duration: 800, useNativeDriver: false }).start();
  }, [pct, anim]);

  const dash = anim.interpolate({ inputRange: [0, 1], outputRange: [circumference, 0] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(148,163,184,0.15)"
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={tokens.colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dash as unknown as number}
          strokeLinecap="round"
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <Text style={styles.value}>
        {done}/{total}
      </Text>
      <Text style={styles.label}>stops</Text>
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(CircleWithoutCollapsable);

const styles = StyleSheet.create({
  value: { color: tokens.colors.text, fontSize: 24, fontWeight: '800' },
  label: {
    color: tokens.colors.muted,
    fontSize: 11,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
