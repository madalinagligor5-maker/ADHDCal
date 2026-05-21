import { ArrowLeft, Heart, ListTodo, Timer } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { Button, Card, Chip, LanguageSwitcher, Mascot, Screen, Text } from '@/components';
import {
  useSettingsStore,
  type FocusBlock,
  type OnboardingGoal,
  type ReminderPrefs,
} from '@/store/settingsStore';
import { useTheme } from '@/theme';

const GOALS: OnboardingGoal[] = ['organize', 'focus', 'routines', 'mood', 'remember', 'calm'];
const BLOCKS: FocusBlock[] = ['morning', 'afternoon', 'evening', 'night'];
const SETUP_STEPS = 4;

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export default function Onboarding() {
  const theme = useTheme();
  const { t } = useTranslation(['onboarding', 'common']);

  const [step, setStep] = useState(0);

  const name = useSettingsStore((s) => s.name);
  const setName = useSettingsStore((s) => s.setName);
  const goals = useSettingsStore((s) => s.goals);
  const setGoals = useSettingsStore((s) => s.setGoals);
  const focusBlocks = useSettingsStore((s) => s.focusBlocks);
  const setFocusBlocks = useSettingsStore((s) => s.setFocusBlocks);
  const reminders = useSettingsStore((s) => s.reminders);
  const setReminders = useSettingsStore((s) => s.setReminders);
  const setOnboardingComplete = useSettingsStore((s) => s.setOnboardingComplete);

  const finish = () => setOnboardingComplete(true);

  if (step === 0) {
    return <WelcomeStep onStart={() => setStep(1)} onHaveAccount={finish} />;
  }

  const isLast = step === SETUP_STEPS;
  const setReminder = (key: keyof ReminderPrefs, value: boolean) =>
    setReminders({ ...reminders, [key]: value });

  return (
    <Screen scroll>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common:actions.back')}
          hitSlop={10}
          onPress={() => setStep((s) => s - 1)}
        >
          <ArrowLeft color={theme.colors.text} size={24} />
        </Pressable>
        <View style={styles.dots}>
          {Array.from({ length: SETUP_STEPS }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    i + 1 === step ? theme.colors.primary : theme.colors.borderStrong,
                  width: i + 1 === step ? 22 : 8,
                },
              ]}
            />
          ))}
        </View>
        <View style={styles.topBarSpacer} />
      </View>

      <Text variant="caption" color="textMuted" style={styles.progress}>
        {t('progress', { current: step, total: SETUP_STEPS })}
      </Text>

      {step === 1 && (
        <StepContainer title={t('about.title')} subtitle={t('about.subtitle')}>
          <Text variant="caption" color="textMuted" style={styles.fieldLabel}>
            {t('about.nameLabel')}
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('about.namePlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            autoFocus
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
          <Text variant="caption" color="textMuted" style={styles.fieldLabel}>
            {t('about.languageLabel')}
          </Text>
          <LanguageSwitcher />
        </StepContainer>
      )}

      {step === 2 && (
        <StepContainer title={t('goals.title')} subtitle={t('goals.subtitle')}>
          <View style={styles.chips}>
            {GOALS.map((goal) => (
              <Chip
                key={goal}
                label={t(`goals.options.${goal}`)}
                selected={goals.includes(goal)}
                onPress={() => setGoals(toggle(goals, goal))}
              />
            ))}
          </View>
        </StepContainer>
      )}

      {step === 3 && (
        <StepContainer title={t('focusHours.title')} subtitle={t('focusHours.subtitle')}>
          <View style={styles.chips}>
            {BLOCKS.map((block) => (
              <Chip
                key={block}
                label={t(`focusHours.options.${block}`)}
                selected={focusBlocks.includes(block)}
                onPress={() => setFocusBlocks(toggle(focusBlocks, block))}
              />
            ))}
          </View>
        </StepContainer>
      )}

      {step === 4 && (
        <StepContainer title={t('reminders.title')} subtitle={t('reminders.subtitle')}>
          <Card elevation="none" style={styles.reminderCard}>
            <ReminderRow
              title={t('reminders.morningSummary')}
              hint={t('reminders.morningSummaryHint')}
              value={reminders.morningSummary}
              onChange={(v) => setReminder('morningSummary', v)}
            />
            <Divider />
            <ReminderRow
              title={t('reminders.eveningSummary')}
              hint={t('reminders.eveningSummaryHint')}
              value={reminders.eveningSummary}
              onChange={(v) => setReminder('eveningSummary', v)}
            />
            <Divider />
            <ReminderRow
              title={t('reminders.gentleNudges')}
              hint={t('reminders.gentleNudgesHint')}
              value={reminders.gentleNudges}
              onChange={(v) => setReminder('gentleNudges', v)}
            />
          </Card>
        </StepContainer>
      )}

      <Button
        label={isLast ? t('nav.finish') : t('nav.next')}
        onPress={() => (isLast ? finish() : setStep((s) => s + 1))}
        style={styles.cta}
      />
    </Screen>
  );
}

function StepContainer({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.step}>
      <Text variant="h1">{title}</Text>
      <Text variant="body" color="textMuted" style={styles.subtitle}>
        {subtitle}
      </Text>
      <View style={styles.stepBody}>{children}</View>
    </View>
  );
}

function ReminderRow({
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
    <View style={styles.reminderRow}>
      <View style={styles.reminderText}>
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

function WelcomeStep({
  onStart,
  onHaveAccount,
}: {
  onStart: () => void;
  onHaveAccount: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation(['onboarding', 'common']);

  const benefits = [
    { key: 'organize', icon: <ListTodo size={24} color={theme.colors.primary} /> },
    { key: 'focus', icon: <Timer size={24} color={theme.colors.teal} /> },
    { key: 'care', icon: <Heart size={24} color={theme.colors.coral} /> },
  ] as const;

  return (
    <Screen scroll>
      <View style={styles.welcomeHeader}>
        <Mascot mood="happy" size={120} />
        <Text variant="h1" center style={styles.appName}>
          {t('common:appName')}
        </Text>
        <Text variant="body" color="textMuted" center>
          {t('common:tagline')}
        </Text>
      </View>

      <View style={styles.benefits}>
        {benefits.map((b) => (
          <Card key={b.key} elevation="sm" style={styles.benefitCard}>
            <View style={styles.benefitRow}>
              <View style={[styles.benefitIcon, { backgroundColor: theme.colors.primaryTint }]}>
                {b.icon}
              </View>
              <View style={styles.benefitText}>
                <Text variant="title">{t(`welcome.benefits.${b.key}.title`)}</Text>
                <Text variant="body" color="textMuted">
                  {t(`welcome.benefits.${b.key}.body`)}
                </Text>
              </View>
            </View>
          </Card>
        ))}
      </View>

      <Button label={t('welcome.getStarted')} onPress={onStart} style={styles.cta} />
      <Button label={t('welcome.haveAccount')} onPress={onHaveAccount} variant="ghost" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topBarSpacer: { width: 24 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  progress: { marginTop: 12 },
  step: { marginTop: 8 },
  subtitle: { marginTop: 8 },
  stepBody: { marginTop: 24 },
  fieldLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
    marginLeft: 4,
  },
  input: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  reminderCard: { gap: 0 },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 14,
  },
  reminderText: { flex: 1, gap: 2 },
  divider: { height: StyleSheet.hairlineWidth },
  cta: { marginTop: 32 },
  welcomeHeader: { alignItems: 'center', marginTop: 24, gap: 8 },
  appName: { marginTop: 12 },
  benefits: { marginTop: 32, gap: 14 },
  benefitCard: {},
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  benefitIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: { flex: 1, gap: 4 },
});
