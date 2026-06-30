import { useCallback, useMemo, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, RefreshControl, StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Header from '../components/Header';
import { Kpi, Loading, Empty, numStyle } from '../ui';
import { api } from '../api';
import { money, dateTime, todayISO, daysAgoISO } from '../format';
import { colors, radius, mono } from '../theme';

const RANGES = [
  { key: 'today', label: 'Hoje', from: () => todayISO() },
  { key: '7', label: '7 dias', from: () => daysAgoISO(6) },
  { key: '30', label: '30 dias', from: () => daysAgoISO(29) },
];

export default function VendasScreen({ navigation }) {
  const [sales, setSales] = useState(null);
  const [range, setRange] = useState('30');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const from = RANGES.find((r) => r.key === range).from();
    const to = todayISO();
    try {
      setSales(await api.get(`/sales?from=${from}&to=${to}`));
    } catch (e) {
      setError(e.message);
      setSales([]);
    }
  }, [range]);

  // Recarrega ao focar (ex.: voltar de "Nova venda") e quando o período muda.
  useFocusEffect(useCallback(() => { setSales(null); load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const totals = useMemo(() => {
    const list = sales || [];
    return { count: list.length, revenue: list.reduce((sum, x) => sum + x.total, 0) };
  }, [sales]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Header title="Vendas" />

      <View style={s.controls}>
        <View style={s.kpis}>
          <Kpi label="Receita" value={money(totals.revenue)} tone="pos" />
          <Kpi label="Nº vendas" value={String(totals.count)} />
        </View>
        <View style={s.rangeRow}>
          {RANGES.map((r) => (
            <TouchableOpacity
              key={r.key}
              onPress={() => setRange(r.key)}
              style={[s.rangeBtn, range === r.key && s.rangeBtnOn]}
            >
              <Text style={[s.rangeText, range === r.key && s.rangeTextOn]}>{r.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {sales === null ? (
        <Loading label="A carregar vendas…" />
      ) : (
        <FlatList
          data={sales}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
          ListEmptyComponent={
            <Empty title="Sem vendas neste período">
              {error || 'Ajuste o período ou registe uma nova venda.'}
            </Empty>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={s.row}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('VendaDetail', { id: item.id })}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.customer}>{item.customer}</Text>
                <Text style={s.meta}>
                  {dateTime(item.created_at)} · {item.items_count} {item.items_count === 1 ? 'item' : 'itens'}
                </Text>
                <Text style={s.seller}>{item.payment_method} · {item.user_name}</Text>
              </View>
              <Text style={[s.total, numStyle]}>{money(item.total)}</Text>
            </TouchableOpacity>
          )}
        />
      )}

      <TouchableOpacity style={s.fab} activeOpacity={0.9} onPress={() => navigation.navigate('NovaVenda')}>
        <Text style={s.fabText}>＋ Nova venda</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  controls: { padding: 14, gap: 12, backgroundColor: colors.brand },
  kpis: { flexDirection: 'row', gap: 10 },
  rangeRow: { flexDirection: 'row', gap: 8 },
  rangeBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)' },
  rangeBtnOn: { backgroundColor: colors.accent },
  rangeText: { color: 'rgba(255,255,255,0.85)', fontWeight: '600', fontSize: 13 },
  rangeTextOn: { color: colors.white },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
    borderRadius: radius.md, padding: 14, marginBottom: 10,
  },
  customer: { fontWeight: '700', fontSize: 15, color: colors.ink },
  meta: { color: colors.inkSoft, fontSize: 12.5, marginTop: 3 },
  seller: { color: colors.inkFaint, fontSize: 12, marginTop: 2 },
  total: { fontWeight: '800', fontSize: 16, color: colors.ink },
  fab: {
    position: 'absolute', right: 16, bottom: 24,
    backgroundColor: colors.brand, paddingHorizontal: 20, paddingVertical: 14,
    borderRadius: 999, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  fabText: { color: colors.white, fontWeight: '800', fontSize: 15 },
});
