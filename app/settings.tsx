import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch, TextInput, View } from 'react-native';

import { Card, Chip, LanguageSwitcher, Screen, SegmentedToggle, Text } from '@/components';
import { ensureNotificationPermission, syncReminders } from '@/features/notifications';
import { useSettingsStore, type ReminderPrefs, type ThemeMode } from '@/store/settingsStore';
import { useTheme } from '@/theme';
import { formatTime } from '@/utils/date';

const MORNING_TIMES = ['06:00', '07:00', '08:00', '09:00'];
const EVENING_TIMES = ['18:00', '19:00', '20:00', '21:00'];

export default function SettingsScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation(['settings', 'notifications']);

  const name = useSettingsStore((s) => s.name);
  const setName = useSettingsStore((s) => s.setName);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const setReduceMotion = useSettingsStore((s) => s.setReduceMotion);
  const reminders = useSettingsStore((s) => s.reminders);
  const setReminders = useSettingsStore((s) => s.setReminders);

  const [permissionDenied, setPermissionDenied] = useState(false);

  const update = (patch: Partial<ReminderPrefs>) => {
    setReminders({ ...reminders, ...patch });
    void syncReminders();
  };

  const onToggleEnabled = async (value: boolean) => {
    if (value) {
      const granted = await ensureNotificationPermission();
      setPermissionDenied(!granted);
    } else {
      setPermissionDenied(false);
    }
    update({ enabled: value });
  };

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: 'system', label: t('appearance.system') },
    { value: 'light', label: t('appearance.light') },
    { value: 'dark', label: t('appearance.dark') },
  ];

  return (
    <Screen scroll edges={[]}>
      <Text variant="caption" color="textMuted" style={styles.label}>
        {t('profile.title')}
      </Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={t('profile.namePlaceholder')}
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.input,
          theme.typography.body,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            color: theme.colors.text,
          },
        ]}
      />

      <Text variant="caption" color="textMuted" style={styles.label}>
        {t('language.title')}
      </Text>
      <LanguageSwitcher />

      <Text variant="caption" color="textMuted" style={styles.label}>
        {t('appearance.title')}
      </Text>
      <Text variant="caption" color="textMuted" style={styles.subLabel}>
        {t('appearance.themeMode')}
      </Text>
      <SegmentedToggle options={themeOptions} value={themeMode} onChange={setThemeMode} />

      <Card style={styles.motionCard} elevation="none">
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text variant="bodyStrong">{t('appearance.reduceMotion')}</Text>
            <Text variant="caption" color="textMuted">
              {t('appearance.reduceMotionHint')}
            </Text>
          </View>
          <Switch
            value={reduceMotion}
            onValueChange={setReduceMotion}
            trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
          />
        </View>
      </Card>

      <Text variant="caption" color="textMuted" style={styles.label}>
        {t('notifications:title')}
      </Text>
      <Card elevation="none">
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text variant="bodyStrong">{t('notifications:enable')}</Text>
            <Text variant="caption" color="textMuted">
              {t('notifications:enableHint')}
            </Text>
          </View>
          <Switch
            value={reminders.enabled}
            onValueChange={onToggleEnabled}
            trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
          />
        </View>

        {permissionDenied ? (
          <Text variant="caption" color="danger" style={styles.denied}>
            {t('notifications:permissionDenied')}
          </Text>
        ) : null}

        {reminders.enabled ? (
          <View style={styles.reminderBody}>
            <Divider />
            <ReminderToggle
              title={t('notifications:morning.label')}
              hint={t('notifications:morning.hint')}
              value={reminders.morningSummary}
              onChange={(v) => update({ morningSummary: v })}
            />
            {reminders.morningSummary ? (
              <View style={styles.times}>
                {MORNING_TIMES.map((time) => (
                  <Chip
                    key={time}
                    label={formatTime(time, i18n.language)}
                    selected={reminders.morningTime === time}
                    onPress={() => update({ morningTime: time })}
                  />
                ))}
              </View>
            ) : null}

            <Divider />
            <ReminderToggle
              title={t('notifications:evening.label')}
              hint={t('notifications:evening.hint')}
              value={reminders.eveningSummary}
              onChange={(v) => update({ eveningSummary: v })}
            />
            {reminders.eveningSummary ? (
              <View style={styles.times}>
                {EVENING_TIMES.map((time) => (
                  <Chip
                    key={time}
                    label={formatTime(time, i18n.language)}
                    selected={reminders.eveningTime === time}
                    onPress={() => update({ eveningTime: time })}
                  />
                ))}
              </View>
            ) : null}

            <Divider />
            <ReminderToggle
              title={t('notifications:nudges.label')}
              hint={t('notifications:nudges.hint')}
              value={reminders.gentleNudges}
              onChange={(v) => update({ gentleNudges: v })}
            />
            {reminders.gentleNudges ? (
              <Text variant="caption" color="textMuted" style={styles.note}>
                {t('notifications:habitsNote')}
              </Text>
            ) : null}
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}

function ReminderToggle({
  title,
  hint,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" color="textMuted">
          {hint}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
      />
    </View>
  );
}

function Divider() {
  const theme = useTheme();
  return <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />;
}

const styles = StyleSheet.create({
  label: {
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 10,
    marginLeft: 4,
  },
  subLabel: { marginBottom: 8, marginLeft: 4 },
  input: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
  },
  motionCard: { marginTop: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  rowText: { flex: 1, gap: 2 },
  denied: { marginTop: 12 },
  reminderBody: { gap: 12, marginTop: 4 },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: {},
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
});
