import React, { useMemo } from 'react';
import { Pressable } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme, Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './ThemeContext';
import { useRootNav, type RootStackParamList, type TabParamList } from './navTypes';
import type { IconName } from './components/ui';

import DashboardScreen from './screens/DashboardScreen';
import TransactionsScreen from './screens/TransactionsScreen';
import BudgetsScreen from './screens/BudgetsScreen';
import WalletScreen from './screens/WalletScreen';
import TransactionFormScreen from './screens/TransactionFormScreen';
import BudgetFormScreen from './screens/BudgetFormScreen';
import AccountFormScreen from './screens/AccountFormScreen';
import GoalFormScreen from './screens/GoalFormScreen';
import SettingsScreen from './screens/SettingsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const TAB_ICONS: Record<keyof TabParamList, [IconName, IconName]> = {
  Home: ['home', 'home-outline'],
  Transactions: ['list', 'list-outline'],
  Budgets: ['pie-chart', 'pie-chart-outline'],
  Wallet: ['wallet', 'wallet-outline'],
};

function SettingsButton() {
  const nav = useRootNav();
  const { colors } = useTheme();
  return (
    <Pressable onPress={() => nav.navigate('Settings')} hitSlop={12} style={{ paddingHorizontal: 16 }} accessibilityLabel="Settings">
      <Ionicons name="settings-outline" size={22} color={colors.text} />
    </Pressable>
  );
}

function Tabs() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerRight: () => <SettingsButton />,
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons name={TAB_ICONS[route.name][focused ? 0 : 1]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} options={{ title: 'Overview' }} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Budgets" component={BudgetsScreen} />
      <Tab.Screen name="Wallet" component={WalletScreen} options={{ title: 'Accounts & Goals', tabBarLabel: 'Wallet' }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { colors, isDark } = useTheme();
  const navTheme = useMemo<Theme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.bg,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        primary: colors.primary,
      },
    };
  }, [isDark, colors]);

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          presentation: 'modal',
          headerTitleStyle: { fontWeight: '700' },
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="TransactionForm" component={TransactionFormScreen} options={{ title: 'Transaction' }} />
        <Stack.Screen name="BudgetForm" component={BudgetFormScreen} options={{ title: 'Budget' }} />
        <Stack.Screen name="AccountForm" component={AccountFormScreen} options={{ title: 'Account' }} />
        <Stack.Screen name="GoalForm" component={GoalFormScreen} options={{ title: 'Savings Goal' }} />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings', presentation: 'card' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
