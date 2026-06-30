import { StatusBar } from 'expo-status-bar';
import { View, Text, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AuthProvider, useAuth } from './src/auth';
import { colors } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import VendasScreen from './src/screens/VendasScreen';
import NovaVendaScreen from './src/screens/NovaVendaScreen';
import VendaDetailScreen from './src/screens/VendaDetailScreen';
import StockScreen from './src/screens/StockScreen';
import RelatoriosScreen from './src/screens/RelatoriosScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function tabIcon(emoji) {
  return ({ focused }) => (
    <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>
  );
}

// Separadores filtrados por perfil — espelha o web (colaborador só vê Vendas).
function Tabs() {
  const { isRep } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkFaint,
        tabBarStyle: { borderTopColor: colors.line },
      }}
    >
      {isRep && (
        <Tab.Screen name="Relatórios" component={RelatoriosScreen} options={{ tabBarIcon: tabIcon('📊') }} />
      )}
      <Tab.Screen name="Vendas" component={VendasScreen} options={{ tabBarIcon: tabIcon('🧾') }} />
      {isRep && (
        <Tab.Screen name="Stock" component={StockScreen} options={{ tabBarIcon: tabIcon('📦') }} />
      )}
    </Tab.Navigator>
  );
}

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.white, fontWeight: '800', fontSize: 28 }}>S</Text>
      </View>
      <ActivityIndicator color="rgba(255,255,255,0.7)" />
    </View>
  );
}

function Root() {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;

  return (
    <Stack.Navigator>
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      ) : (
        <>
          <Stack.Screen name="Main" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="NovaVenda"
            component={NovaVendaScreen}
            options={{ title: 'Nova venda', presentation: 'modal', headerTintColor: colors.brand }}
          />
          <Stack.Screen
            name="VendaDetail"
            component={VendaDetailScreen}
            options={({ route }) => ({ title: `Venda #${route.params.id}`, headerTintColor: colors.brand })}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <Root />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
