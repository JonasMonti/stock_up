import { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Header from '../components/Header';
import { Card, Loading, Empty, Kpi, numStyle } from '../ui';
import { api } from '../api';
import { money, qty as fmtQty, daysAgoISO, todayISO } from '../format';
import { colors, mono } from '../theme';

const RANGES = [
  { key: '7', label: '7 dias', from: () => daysAgoISO(6) },
  { key: '30', label: '30 dias', from: () => daysAgoISO(29) },
  { key: '90', label: '90 dias', from: () => daysAgoISO(89) },
];

export default function RelatoriosScreen() {
  const [data, setData] = useState(null);
  const [range, setRange] = useState('30');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const from = RANGES.find((r) => r.key === range).from();
    try {
      setData(await api.get(`/reports/summary?from=${from}&to=${todayISO()}`));
    } catch (e) {
      setError(e.message);
      setData(false);
    }
  }, [range]);

  useFocusEffect(useCallback(() => { setData(null); load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const k = data?.kpis;

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Header title="Relatórios" />
      <View style={s.rangeRow}>
        {RANGES.map((r) => (
          <TouchableOpacity key={r.key} onPress={() => setRange(r.key)} style={[s.rangeBtn, range === r.key && s.rangeBtnOn]}>
            <Text style={[s.rangeText, range === r.key && s.rangeTextOn]}>{r.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {data === null ? (
        <Loading label="A calcular…" />
      ) : !k ? (
        <Empty title="Sem dados">{error || 'Tente novamente.'}</Empty>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 14, gap: 12 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        >
          <View style={s.kpiRow}>
            <Kpi label="Receita" value={money(k.revenue)} tone="pos" />
            <Kpi label="Resultado líq." value={money(k.netResult)} tone={k.netResult >= 0 ? 'pos' : 'neg'} />
          </View>
          <View style={s.kpiRow}>
            <Kpi label="Margem bruta" value={money(k.grossProfit)} />
            <Kpi label="Despesas" value={money(k.expenses)} tone="neg" />
          </View>
          <View style={s.kpiRow}>
            <Kpi label="Nº vendas" value={String(k.salesCount)} />
            <Kpi label="Valor em stock" value={money(k.stockValue)} />
          </View>

          <Card>
            <Text style={s.cardTitle}>Inventário</Text>
            <View style={s.invRow}><Text style={s.invLabel}>Referências (SKUs)</Text><Text style={[s.invValue, numStyle]}>{k.skus}</Text></View>
            <View style={s.invRow}><Text style={s.invLabel}>Com stock baixo</Text><Text style={[s.invValue, numStyle, k.lowStock > 0 && { color: colors.neg }]}>{k.lowStock}</Text></View>
            <View style={s.invRow}><Text style={s.invLabel}>Custo das vendas (COGS)</Text><Text style={[s.invValue, numStyle]}>{money(k.cogs)}</Text></View>
          </Card>

          <Card>
            <Text style={s.cardTitle}>Produtos mais vendidos</Text>
            {data.topProducts.length === 0 ? (
              <Text style={{ color: colors.inkFaint, paddingVertical: 8 }}>Sem vendas no período.</Text>
            ) : data.topProducts.map((p) => (
              <View key={p.sku} style={s.topRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.topName} numberOfLines={1}>{p.name}</Text>
                  <Text style={s.topQty}>{fmtQty(p.qty)} un.</Text>
                </View>
                <Text style={[s.topRev, numStyle]}>{money(p.revenue)}</Text>
              </View>
            ))}
          </Card>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  rangeRow: { flexDirection: 'row', gap: 8, padding: 14, backgroundColor: colors.brand },
  rangeBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)' },
  rangeBtnOn: { backgroundColor: colors.accent },
  rangeText: { color: 'rgba(255,255,255,0.85)', fontWeight: '600', fontSize: 13 },
  rangeTextOn: { color: colors.white },
  kpiRow: { flexDirection: 'row', gap: 12 },
  cardTitle: { fontWeight: '800', fontSize: 15, color: colors.ink, marginBottom: 10 },
  invRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  invLabel: { color: colors.inkSoft, fontSize: 14 },
  invValue: { fontWeight: '700', color: colors.ink, fontSize: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  topName: { fontWeight: '700', color: colors.ink, fontSize: 14 },
  topQty: { color: colors.inkFaint, fontSize: 12, marginTop: 1, fontFamily: mono },
  topRev: { fontWeight: '800', color: colors.ink, fontSize: 14 },
});
