import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../context/AppContext';
import { COLORS } from '../constants/theme';
import { navigationRef } from './navigationRef';
import OfflineBanner from '../components/OfflineBanner';
import SplashScreen from '../screens/splash/SplashScreen';

// Screens — S-01 s.d. S-13 sesuai PRD bagian 6
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import HomeScreen from '../screens/home/HomeScreen';
import ConcertDetailScreen from '../screens/concerts/ConcertDetailScreen';
import TicketSelectScreen from '../screens/tickets/TicketSelectScreen';
import CheckoutScreen from '../screens/orders/CheckoutScreen';
import PaymentInstructionScreen from '../screens/orders/PaymentInstructionScreen';
import UploadProofScreen from '../screens/orders/UploadProofScreen';
import OrderHistoryScreen from '../screens/orders/OrderHistoryScreen';
import OrderDetailScreen from '../screens/orders/OrderDetailScreen';
import ETicketScreen from '../screens/tickets/ETicketScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_META = {
  Home: { label: 'Beranda', active: 'home', inactive: 'home-outline' },
  Orders: { label: 'Pesanan', active: 'receipt', inactive: 'receipt-outline' },
  Profile: { label: 'Profil', active: 'person', inactive: 'person-outline' },
};

function CustomTabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const meta = TAB_META[route.name];
        if (!meta) return null;

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
        };

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            style={styles.tabItem}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={meta.label}
          >
            <Ionicons
              name={isFocused ? meta.active : meta.inactive}
              size={22}
              color={isFocused ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]} numberOfLines={1}>
              {meta.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <CustomTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Orders" component={OrderHistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// Stack di web react-navigation membutuhkan tinggi eksplisit agar ScrollView bisa menggulir.
const STACK_CARD_STYLE = { flex: 1, minHeight: 0, height: '100%' };

function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, cardStyle: STACK_CARD_STYLE }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ConcertDetail" component={ConcertDetailScreen} />
      <Stack.Screen name="TicketSelect" component={TicketSelectScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      <Stack.Screen name="PaymentInstruction" component={PaymentInstructionScreen} />
      <Stack.Screen name="UploadProof" component={UploadProofScreen} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen name="ETicket" component={ETicketScreen} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { isLoading } = useApp();

  if (isLoading) return <SplashScreen />;

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer ref={navigationRef}>
        <AppStack />
      </NavigationContainer>
      <OfflineBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tabItem: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    gap: 3,
  },
  tabLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '500' },
  tabLabelActive: { color: COLORS.primary, fontWeight: '700' },
});
