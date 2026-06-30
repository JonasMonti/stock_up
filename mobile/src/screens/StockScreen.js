import { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TextInput, RefreshControl, StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Header from '../components/Header';
import { Loading, Empty, numStyle } from '../ui';
import { api } from '../api';
import { money, qty as fmtQty } from '../format';
import { colors, radius, mono } from '../theme';

export default function StockScreen() {
  const [products, setProducts] = useState(null);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setProducts(await api.get('/products')); }
    catch { setProducts([]); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const list = (products || []).filter((p) => {
    const q = search.toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Header title="Stock" />
      <View style={{ padding: 14, backgroundColor: colors.brand }}>
        <TextInput
          style={s.search}
          value={search}
          onChangeText={setSearch}
          placeholder="Procurar produto ou SKU…"
          placeholderTextColor="rgba(255,255,255,0.5)"
          autoCapitalize="none"
        />
      </View>

      {products === null ? (
        <Loading label="A carregar stock…" />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
          ListEmptyComponent={<Empty title="Sem produtos">Adicione produtos no painel de PC.</Empty>}
          renderItem={({ item }) => {
            const low = item.stock_qty <= item.min_stock;
            return (
              <View style={s.row}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.name} numberOfLines={1}>{item.name}</Text>
                  <Text style={s.meta}>{item.sku} · {item.category}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[s.stock, numStyle, low && { color: colors.neg }]}>
                    {fmtQty(item.stock_qty)} {item.unit}
                  </Text>
                  <Text style={[s.price, numStyle]}>{money(item.sale_price)}</Text>
                  {low ? <Text style={s.lowTag}>Stock baixo</Text> : null}
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  search: {
    backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: radius.sm,
    paddingHorizontal: 12, paddingVertical: 10, color: colors.white, fontSize: 15,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
    borderRadius: radius.md, padding: 14, marginBottom: 10,
  },
  name: { fontWeight: '700', fontSize: 15, color: colors.ink },
  meta: { color: colors.inkFaint, fontSize: 12, marginTop: 2, fontFamily: mono },
  stock: { fontWeight: '800', fontSize: 16, color: colors.ink },
  price: { color: colors.inkSoft, fontSize: 13, marginTop: 2 },
  lowTag: { color: colors.neg, fontSize: 11, fontWeight: '700', marginTop: 2 },
});
