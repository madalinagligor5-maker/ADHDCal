import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/i18n';
import { configureNotificationHandler, syncReminders } from '@/features/notifications';
import { useFocusStore } from '@/store/focusStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useMoodStore } from '@/store/moodStore';
import { useProjectsStore } from '@/store/projectsStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTasksStore } from '@/store/tasksStore';
import { ThemeProvider, useAppFonts, useTheme } from '@/theme';

configureNotificationHandler();

function RootNavigator() {
  const theme = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const hasHydrated = useSettingsStore((s) => s.hasHydrated);
  const onboardingComplete = useSettingsStore((s) => s.onboardingComplete);
  const fontsLoaded = useAppFonts();
  // Re-render the navigator on language change so screen options re-translate.
  const { t } = useTranslation(['more', 'settings', 'tasks', 'common']);

  const ready = hasHydrated && fontsLoaded;

  // Load persisted data from SQLite once, after the app is ready.
  useEffect(() => {
    if (ready) {
      void useTasksStore.getState().load();
      void useProjectsStore.getState().load();
      void useFocusStore.getState().load();
      void useHabitsStore.getState().load();
      void useMoodStore.getState().load();
      void syncReminders();
    }
  }, [ready]);

  // First-run guard: keep new users in onboarding, returning users out of it.
  useEffect(() => {
    if (!ready) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboardingComplete && !inOnboarding) {
      router.replace('/onboarding');
    } else if (onboardingComplete && inOnboarding) {
      router.replace('/');
    }
  }, [ready, onboardingComplete, segments, router]);

  if (!ready) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.colors.bg }]}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  // Themed header shared by the "More" stack sub-screens.
  const headerOptions = {
    headerShown: true,
    headerStyle: { backgroundColor: theme.colors.bg },
    headerShadowVisible: false,
    headerTintColor: theme.colors.primary,
    headerTitleStyle: { fontFamily: theme.fontFamily.bold, color: theme.colors.text },
    headerBackTitle: t('common:actions.back'),
  };

  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="mood"
          options={{ ...headerOptions, title: t('more:items.mood.title') }}
        />
        <Stack.Screen
          name="calendar"
          options={{ ...headerOptions, title: t('more:items.calendar.title') }}
        />
        <Stack.Screen
          name="coach"
          options={{ ...headerOptions, title: t('more:items.coach.title') }}
        />
        <Stack.Screen
          name="stats"
          options={{ ...headerOptions, title: t('more:items.stats.title') }}
        />
        <Stack.Screen name="settings" options={{ ...headerOptions, title: t('settings:title') }} />
        <Stack.Screen name="task/[id]" options={{ ...headerOptions, title: t('tasks:title') }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <ThemeProvider>
          <RootNavigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
