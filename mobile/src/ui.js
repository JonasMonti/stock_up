import { Text, TextInput, TouchableOpacity, View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, radius, mono } from './theme';

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({ title, onPress, disabled, variant = 'primary', style }) {
  const bg = variant === 'primary' ? colors.brand : variant === 'danger' ? colors.neg : colors.surface;
  const fg = variant === 'ghost' ? colors.ink : colors.white;
  const border = variant === 'ghost' ? colors.line : 'transparent';
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled}
      style={[s.btn, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : 1 }, style]}
    >
      <Text style={[s.btnText, { color: fg }]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Field({ label, ...props }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.inkFaint}
        style={s.input}
        {...props}
      />
    </View>
  );
}

export function Kpi({ label, value, tone }) {
  const valueColor = tone === 'pos' ? colors.pos : tone === 'neg' ? colors.neg : colors.ink;
  return (
    <View style={s.kpi}>
      <Text style={s.kpiLabel}>{label}</Text>
      <Text style={[s.kpiValue, { color: valueColor }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

export function Pill({ text }) {
  return (
    <View style={s.pill}>
      <Text style={s.pillText}>{text}</Text>
    </View>
  );
}

export function Loading({ label }) {
  return (
    <View style={{ paddingVertical: 40, alignItems: 'center', gap: 10 }}>
      <ActivityIndicator color={colors.brand} />
      {label ? <Text style={{ color: colors.inkFaint }}>{label}</Text> : null}
    </View>
  );
}

export function Empty({ title, children }) {
  return (
    <View style={{ paddingVertical: 48, alignItems: 'center', gap: 6 }}>
      <Text style={{ fontWeight: '700', fontSize: 15, color: colors.ink }}>{title}</Text>
      {children ? <Text style={{ color: colors.inkFaint, textAlign: 'center' }}>{children}</Text> : null}
    </View>
  );
}

export const numStyle = { fontFamily: mono, fontVariant: ['tabular-nums'] };

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
  },
  btn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontWeight: '700', fontSize: 15 },
  label: { fontSize: 13, fontWeight: '600', color: colors.inkSoft, marginBottom: 6 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.ink,
  },
  kpi: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    minWidth: 0,
  },
  kpiLabel: { fontSize: 11.5, color: colors.inkFaint, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.3 },
  kpiValue: { fontSize: 19, fontWeight: '800', fontFamily: mono, fontVariant: ['tabular-nums'] },
  pill: { backgroundColor: colors.surface2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  pillText: { fontSize: 12, color: colors.inkSoft, fontWeight: '600' },
});
