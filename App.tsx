import React, { Suspense } from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SQLiteProvider } from 'expo-sqlite';
import { DB_NAME, migrate } from './src/db/schema';
import { DataProvider } from './src/data/DataContext';
import { RootNavigator } from './src/navigation';
import { ThemeProvider, useTheme } from './src/ThemeContext';
import { darkColors, lightColors } from './src/theme';

function Loading() {
  const dark = useColorScheme() === 'dark';
  const c = dark ? darkColors : lightColors;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
      <ActivityIndicator size="large" color={c.primary} />
    </View>
  );
}

function ThemedApp() {
  const { isDark } = useTheme();
  return (
    <>
      <RootNavigator />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Suspense fallback={<Loading />}>
        <SQLiteProvider databaseName={DB_NAME} onInit={migrate} useSuspense>
          <DataProvider>
            <ThemeProvider>
              <ThemedApp />
            </ThemeProvider>
          </DataProvider>
        </SQLiteProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}
