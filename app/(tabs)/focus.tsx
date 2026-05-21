import * as Haptics from 'expo-haptics';
import { Pause, Play, RotateCcw } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, Pressable, StyleSheet, View } from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';

import { Card, Chip, Plant, ProgressRing, Screen, SegmentedToggle, Text } from '@/components';
import {
  AMBIENT_SOUNDS,
  formatClock,
  playAmbient,
  stopAmbient,
  useFocusTimer,
  type AmbientSound,
  type FocusMode,
} from '@/features/focus';
import { useFocusStore } from '@/store/focusStore';
import { useReduceMotion, useTheme } from '@/theme';

const { width } = Dimensions.get('window');

export default function FocusScreen() {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation('focus');
  const logSession = useFocusStore((s) => s.logSession);

  const [sound, setSound] = useState<AmbientSound>('none');
  const [celebrate, setCelebrate] = useState(false);

  const timer = useFocusTimer({
    onFocusComplete: ({ mode, durationMinutes, startedAt }) => {
      void logSession({ mode, durationMinutes, completed: true, startedAt });
      if (!reduceMotion) setCelebrate(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    },
  });

  // Auto-dismiss the celebration overlay.
  useEffect(() => {
    if (!celebrate) return;
    const id = setTimeout(() => setCelebrate(false), 3000);
    return () => clearTimeout(id);
  }, [celebrate]);

  // Stop ambient audio when leaving the screen.
  useEffect(() => () => void stopAmbient(), []);

  const suggestions = t('breakSuggestions', { returnObjects: true }) as string[];
  const suggestion = useMemo(
    () => suggestions[Math.floor(Math.random() * suggestions.length)] ?? suggestions[0],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timer.phase],
  );

  const selectSound = (next: AmbientSound) => {
    setSound(next);
    void playAmbient(next);
  };

  const isFocus = timer.phase === 'focus';
  const plantProgress = isFocus ? timer.progress : 1;
  const breakMinutes = Math.round(timer.totalSeconds / 60);

  return (
    <Screen scroll>
      <Text variant="h1" style={styles.title}>
        {t('title')}
      </Text>

      <SegmentedToggle<FocusMode>
        options={[
          { value: 'pomodoro', label: t('modes.pomodoro') },
          { value: 'deep', label: t('modes.deep') },
        ]}
        value={timer.mode}
        onChange={timer.switchMode}
      />

      <View style={styles.center}>
        <Plant progress={plantProgress} size={96} />

        <ProgressRing
          progress={timer.progress}
          size={Math.min(width - 80, 280)}
          color={isFocus ? theme.colors.success : theme.colors.teal}
        >
          <Text variant="h1" style={styles.clock}>
            {formatClock(timer.remaining)}
          </Text>
          <Text variant="caption" color="textMuted">
            {t(`phase.${timer.phase}`)}
          </Text>
        </ProgressRing>

        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('controls.reset')}
            onPress={timer.reset}
            style={[styles.secondaryBtn, { borderColor: theme.colors.border }]}
          >
            <RotateCcw size={22} color={theme.colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={timer.running ? t('controls.pause') : t('controls.start')}
            onPress={timer.running ? timer.pause : timer.start}
            style={[styles.playBtn, { backgroundColor: theme.colors.primary }]}
          >
            {timer.running ? (
              <Pause size={30} color={theme.colors.onPrimary} fill={theme.colors.onPrimary} />
            ) : (
              <Play size={30} color={theme.colors.onPrimary} fill={theme.colors.onPrimary} />
            )}
          </Pressable>

          <View style={styles.spacer} />
        </View>
      </View>

      <Card elevation="sm" style={styles.upNext}>
        {isFocus ? (
          <Text variant="bodyStrong">{t('upNext', { minutes: breakMinutes })}</Text>
        ) : (
          <>
            <Text variant="bodyStrong">{t('breakNow', { minutes: breakMinutes })}</Text>
            <Text variant="body" color="textMuted" style={styles.suggestion}>
              {suggestion}
            </Text>
            <Pressable accessibilityRole="button" onPress={timer.skipBreak} style={styles.skip}>
              <Text variant="bodyStrong" color="primary">
                {t('skipBreak')}
              </Text>
            </Pressable>
          </>
        )}
      </Card>

      <Text variant="caption" color="textMuted" style={styles.soundsLabel}>
        {t('sounds.label')}
      </Text>
      <View style={styles.sounds}>
        {AMBIENT_SOUNDS.map((s) => (
          <Chip
            key={s}
            label={t(`sounds.${s}`)}
            selected={sound === s}
            onPress={() => selectSound(s)}
          />
        ))}
      </View>

      {celebrate ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <ConfettiCannon
            count={120}
            origin={{ x: width / 2, y: 0 }}
            autoStart
            fadeOut
            explosionSpeed={350}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 16 },
  center: { alignItems: 'center', marginTop: 24, gap: 20 },
  clock: { fontSize: 44, lineHeight: 52 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 28, marginTop: 8 },
  playBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: { width: 52, height: 52 },
  upNext: { marginTop: 32 },
  suggestion: { marginTop: 6 },
  skip: { marginTop: 12 },
  soundsLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 10,
    marginLeft: 4,
  },
  sounds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
