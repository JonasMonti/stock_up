import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Card, Loading, Pill, numStyle } from '../ui';
import { api } from '../api';
import { money, qty as fmtQty, dateTime } from '../format';
import { colors } from '../theme';

export default function VendaDetailScreen({ route }) {
  const { id } = route.params;
  const [sale, setSale] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/sales/${id}`).then(setSale).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <View style={s.center}><Text style={{ color: colors.neg }}>{error}</Text></View>;
  if (!sale) return <Loading />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ padding: 14 }}>
      <Card style={{ marginBottom: 14 }}>
        <View style={s.metaGrid}>
          <Meta label="Cliente" value={sale.customer} />
          <Meta label="Data" value={dateTime(sale.created_at)} mono />
          <Meta label="Vendedor" value={sale.user_name} />
          <View style={{ flex: 1 }}>
            <Text style={s.metaLabel}>Pagamento</Text>
            <Pill text={sale.payment_method} />
          </View>
        </View>
      </Card>

      <Card>
        {sale.items.map((it) => (
          <View key={it.id} style={s.item}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.itemName}>{it.product_name}</Text>
              <Text style={s.itemSku}>{it.sku}</Text>
            </View>
            <Text style={[s.itemQty, numStyle]}>{fmtQty(it.qty)} × {money(it.unit_price)}</Text>
            <Text style={[s.itemTotal, numStyle]}>{money(it.line_total)}</Text>
          </View>
        ))}
        {sale.note ? <Text style={s.note}>Nota: {sale.note}</Text> : null}
        <View style={s.totalRow}>
          <Text style={s.totalLabel}>Total</Text>
          <Text style={[s.totalValue, numStyle]}>{money(sale.total)}</Text>
        </View>
      </Card>
    </ScrollView>
  );
}

function Meta({ label, value, mono }) {
  return (
    <View style={{ flex: 1, minWidth: '45%' }}>
      <Text style={s.metaLabel}>{label}</Text>
      <Text style={[s.metaValue, mono && numStyle]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  metaLabel: { fontSize: 11.5, color: colors.inkFaint, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 4 },
  metaValue: { fontSize: 15, fontWeight: '700', color: colors.ink },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  itemName: { fontWeight: '700', color: colors.ink, fontSize: 14.5 },
  itemSku: { color: colors.inkFaint, fontSize: 12, marginTop: 2, fontFamily: 'monospace' },
  itemQty: { color: colors.inkSoft, fontSize: 13 },
  itemTotal: { fontWeight: '800', color: colors.ink, fontSize: 14.5, minWidth: 72, textAlign: 'right' },
  note: { color: colors.inkSoft, fontStyle: 'italic', marginTop: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 2, borderTopColor: colors.ink },
  totalLabel: { fontWeight: '800', fontSize: 16, color: colors.ink },
  totalValue: { fontWeight: '800', fontSize: 22, color: colors.ink },
});
