import { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { useAuth } from '../auth';
import { getBaseUrl, setBaseUrl } from '../api';
import { Button, Field } from '../ui';
import { colors, radius, mono } from '../theme';

const DEMO = [
  { label: 'Representante', desc: 'acesso total', email: 'rep@stockup.pt', password: 'rep123' },
  { label: 'Colaborador', desc: 'só vendas', email: 'colab@stockup.pt', password: 'colab123' },
];

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [server, setServer] = useState(getBaseUrl());
  // Numa build neutra (sem servidor por omissão) abre logo a secção "Servidor".
  const [showServer, setShowServer] = useState(!getBaseUrl());
  const needsServer = !server.trim();

  async function submit() {
    setError('');
    setBusy(true);
    try {
      await setBaseUrl(server);
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function fill(d) {
    setEmail(d.email);
    setPassword(d.password);
    setError('');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.brand }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.brand}>
          <View style={s.mark}><Text style={s.markText}>S</Text></View>
          <View>
            <Text style={s.brandName}>StockUp</Text>
            <Text style={s.brandSub}>Securnet</Text>
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.title}>Iniciar sessão</Text>
          <Text style={s.lead}>Entre com a sua conta para aceder à sua área.</Text>

          {error ? <Text style={s.error}>{error}</Text> : null}
          {needsServer ? (
            <Text style={s.serverNeeded}>
              Primeira utilização: defina o endereço do servidor em "Servidor", abaixo.
            </Text>
          ) : null}

          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="nome@stockup.pt"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <Field
            label="Palavra-passe"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
            autoCapitalize="none"
          />
          <Button title={busy ? 'A entrar…' : 'Entrar'} onPress={submit} disabled={busy || !email || !password || needsServer} />

          <Text style={s.demoHint}>Contas de demonstração — toque para preencher:</Text>
          {DEMO.map((d) => (
            <TouchableOpacity key={d.email} style={s.demoKey} onPress={() => fill(d)} activeOpacity={0.7}>
              <View style={{ flex: 1 }}>
                <Text style={s.demoLabel}>{d.label} <Text style={s.demoDesc}>· {d.desc}</Text></Text>
                <Text style={s.demoEmail}>{d.email}</Text>
              </View>
              <Text style={s.demoArrow}>↵</Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity onPress={() => setShowServer((v) => !v)} style={{ marginTop: 18 }}>
            <Text style={s.serverToggle}>{showServer ? '▾' : '▸'} Servidor</Text>
          </TouchableOpacity>
          {showServer ? (
            <View style={{ marginTop: 8 }}>
              <Field
                label="Endereço da API"
                value={server}
                onChangeText={setServer}
                placeholder="http://192.168.1.50:4000"
                autoCapitalize="none"
                keyboardType="url"
              />
              <Text style={s.serverHint}>
                O endereço do servidor StockUp. Em desenvolvimento, use o IP do PC na rede local
                (não "localhost"). É guardado neste dispositivo.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll: { padding: 22, paddingTop: 70, paddingBottom: 40 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 22 },
  mark: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  markText: { color: colors.white, fontWeight: '800', fontSize: 22 },
  brandName: { color: colors.white, fontWeight: '800', fontSize: 22 },
  brandSub: { color: 'rgba(255,255,255,0.6)', fontSize: 13, letterSpacing: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 22 },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink },
  lead: { color: colors.inkSoft, marginTop: 4, marginBottom: 18 },
  error: { backgroundColor: '#FBE9E7', color: colors.neg, padding: 10, borderRadius: radius.sm, marginBottom: 14, fontWeight: '600' },
  serverNeeded: { backgroundColor: colors.warnBg, color: colors.accentInk, padding: 10, borderRadius: radius.sm, marginBottom: 14, fontSize: 13, fontWeight: '600' },
  demoHint: { color: colors.inkFaint, fontSize: 12, marginTop: 20, marginBottom: 8 },
  demoKey: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm,
    padding: 12, marginBottom: 8, backgroundColor: colors.paper,
  },
  demoLabel: { fontWeight: '700', color: colors.ink },
  demoDesc: { fontWeight: '400', color: colors.inkFaint },
  demoEmail: { fontFamily: mono, color: colors.inkSoft, fontSize: 13, marginTop: 2 },
  demoArrow: { fontFamily: mono, color: colors.inkFaint, fontSize: 16 },
  serverToggle: { color: colors.inkSoft, fontWeight: '700', fontSize: 14 },
  serverHint: { color: colors.inkFaint, fontSize: 12, lineHeight: 17 },
});
