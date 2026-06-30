import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth';
import { colors } from '../theme';

// Barra de topo dos separadores principais: título + utilizador + sair.
export default function Header({ title, right }) {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  return (
    <View style={[s.bar, { paddingTop: insets.top + 10 }]}>
      <View style={{ flex: 1 }}>
        <Text style={s.title}>{title}</Text>
        {user ? <Text style={s.sub}>{user.name}</Text> : null}
      </View>
      {right}
      <TouchableOpacity onPress={logout} style={s.logout} hitSlop={8}>
        <Text style={s.logoutText}>Sair</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 12,
    backgroundColor: colors.brand,
    gap: 10,
  },
  title: { color: colors.white, fontSize: 22, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.6)', fontSize: 12.5, marginTop: 1 },
  logout: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  logoutText: { color: colors.white, fontWeight: '700', fontSize: 13 },
});
