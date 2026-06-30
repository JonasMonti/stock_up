import { useEffect, useMemo, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, Alert, StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loading, numStyle } from '../ui';
import { api } from '../api';
import { money, qty as fmtQty } from '../format';
import { colors, radius, mono } from '../theme';

const PAYMENTS = ['Numerário', 'Multibanco', 'MB Way', 'Transferência', 'A crédito'];

export default function NovaVendaScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState(null);
  const [search, setSearch] = useState('');
  const [lines, setLines] = useState({}); // { [productId]: qty }
  const [customer, setCustomer] = useState('');
  const [payment, setPayment] = useState(PAYMENTS[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/products').then(setProducts).catch((e) => {
      Alert.alert('Erro', e.message);
      setProducts([]);
    });
  }, []);

  const filtered = useMemo(() => {
    const list = products || [];
    const q = search.toLowerCase();
    return list.filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [products, search]);

  const byId = useMemo(() => {
    const m = {};
    (products || []).forEach((p) => { m[p.id] = p; });
    return m;
  }, [products]);

  function setQty(id, q) {
    setLines((cur) => {
      const next = { ...cur };
      const clamped = Math.max(0, q);
      if (clamped === 0) delete next[id];
      else next[id] = clamped;
      return next;
    });
  }

  const total = useMemo(
    () => Object.entries(lines).reduce((sum, [id, q]) => sum + (byId[id]?.sale_price || 0) * q, 0),
    [lines, byId]
  );
  const itemCount = Object.keys(lines).length;

  async function submit() {
    if (itemCount === 0) return;
    setBusy(true);
    try {
      await api.post('/sales', {
        customer: customer || 'Cliente',
        payment_method: payment,
        items: Object.entries(lines).map(([id, q]) => ({
          product_id: Number(id),
          qty: q,
          unit_price: byId[id].sale_price,
        })),
      });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Não foi possível registar', e.message);
    } finally {
      setBusy(false);
    }
  }

  if (products === null) return <Loading label="A carregar produtos…" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 14, paddingBottom: 140 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <Text style={s.label}>Cliente</Text>
            <TextInput
              style={s.input}
              value={customer}
              onChangeText={setCustomer}
              placeholder="Cliente"
              placeholderTextColor={colors.inkFaint}
            />
            <Text style={[s.label, { marginTop: 14 }]}>Pagamento</Text>
            <View style={s.chips}>
              {PAYMENTS.map((p) => (
                <TouchableOpacity key={p} onPress={() => setPayment(p)} style={[s.chip, payment === p && s.chipOn]}>
                  <Text style={[s.chipText, payment === p && s.chipTextOn]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[s.label, { marginTop: 14 }]}>Produtos</Text>
            <TextInput
              style={s.input}
              value={search}
              onChangeText={setSearch}
              placeholder="Procurar produto ou SKU…"
              placeholderTextColor={colors.inkFaint}
              autoCapitalize="none"
            />
          </View>
        }
        ListEmptyComponent={<Text style={{ color: colors.inkFaint, padding: 16 }}>Sem produtos.</Text>}
        renderItem={({ item }) => {
          const out = item.stock_qty <= 0;
          const q = lines[item.id] || 0;
          return (
            <TouchableOpacity
              activeOpacity={out ? 1 : 0.7}
              disabled={out}
              onPress={() => !q && setQty(item.id, 1)}
              style={[s.prod, q > 0 && s.prodOn, out && { opacity: 0.45 }]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.prodName} numberOfLines={1}>{item.name}</Text>
                <Text style={s.prodMeta}>{item.sku} · stock {fmtQty(item.stock_qty)} {item.unit}</Text>
              </View>
              {q > 0 ? (
                <View style={s.stepper}>
                  <TouchableOpacity style={s.stepBtn} onPress={() => setQty(item.id, q - 1)}><Text style={s.stepText}>−</Text></TouchableOpacity>
                  <Text style={[s.stepQty, numStyle]}>{q}</Text>
                  <TouchableOpacity style={s.stepBtn} onPress={() => setQty(item.id, q + 1)} disabled={q >= item.stock_qty}>
                    <Text style={s.stepText}>＋</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={[s.prodPrice, numStyle]}>{money(item.sale_price)}</Text>
              )}
            </TouchableOpacity>
          );
        }}
      />

      <View style={[s.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.bottomLabel}>{itemCount} {itemCount === 1 ? 'produto' : 'produtos'}</Text>
          <Text style={[s.bottomTotal, numStyle]}>{money(total)}</Text>
        </View>
        <TouchableOpacity
          style={[s.submit, (busy || itemCount === 0) && { opacity: 0.5 }]}
          disabled={busy || itemCount === 0}
          onPress={submit}
          activeOpacity={0.9}
        >
          <Text style={s.submitText}>{busy ? 'A guardar…' : 'Registar venda'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.inkSoft, marginBottom: 6 },
  input: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
    borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, color: colors.ink,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { color: colors.inkSoft, fontWeight: '600', fontSize: 13 },
  chipTextOn: { color: colors.white },
  prod: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
    borderRadius: radius.md, padding: 12, marginBottom: 8,
  },
  prodOn: { borderColor: colors.accent, backgroundColor: colors.warnBg },
  prodName: { fontWeight: '700', fontSize: 14.5, color: colors.ink },
  prodMeta: { color: colors.inkFaint, fontSize: 12, marginTop: 2, fontFamily: mono },
  prodPrice: { fontWeight: '800', fontSize: 15, color: colors.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 18, fontWeight: '800', color: colors.ink },
  stepQty: { minWidth: 30, textAlign: 'center', fontWeight: '800', fontSize: 16, color: colors.ink },
  bottom: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line,
    paddingHorizontal: 16, paddingTop: 12,
  },
  bottomLabel: { color: colors.inkFaint, fontSize: 12 },
  bottomTotal: { fontWeight: '800', fontSize: 22, color: colors.ink },
  submit: { backgroundColor: colors.brand, paddingHorizontal: 24, paddingVertical: 14, borderRadius: radius.sm },
  submitText: { color: colors.white, fontWeight: '800', fontSize: 16 },
});
