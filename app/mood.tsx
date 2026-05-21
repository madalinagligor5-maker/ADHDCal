import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';

import { Button, Card, MoodFace, Screen, Text, type MoodLevel } from '@/components';
import { MoodTrendChart, dailyMoodAverages } from '@/features/mood';
import { useMoodStore } from '@/store/moodStore';
import { useTheme } from '@/theme';
import { formatDateTime } from '@/utils/date';

const LEVELS: MoodLevel[] = [1, 2, 3, 4, 5];
const TREND_DAYS = 14;

export default function MoodScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation('mood');
  const { width } = useWindowDimensions();

  const entries = useMoodStore((s) => s.entries);
  const addEntry = useMoodStore((s) => s.addEntry);

  const [selected, setSelected] = useState<MoodLevel | null>(null);
  const [note, setNote] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const trend = useMemo(() => dailyMoodAverages(entries, TREND_DAYS), [entries]);
  const hasData = useMemo(() => trend.some((d) => d.average !== null), [trend]);

  useEffect(() => {
    if (!justSaved) return;
    const id = setTimeout(() => setJustSaved(false), 2800);
    return () => clearTimeout(id);
  }, [justSaved]);

  const save = () => {
    if (selected === null) return;
    void addEntry({ level: selected, note: note.trim() || null });
    setSelected(null);
    setNote('');
    setJustSaved(true);
  };

  const chartWidth = width - 24 * 2 - 20 * 2;

  return (
    <Screen scroll edges={[]}>
      <Card elevation="sm">
        <Text variant="title">{t('checkIn.question')}</Text>
        <View style={styles.faces}>
          {LEVELS.map((level) => (
            <MoodFace
              key={level}
              level={level}
              size={48}
              selected={selected === level}
              accessibilityLabel={t(`levels.${level}`)}
              onPress={() => setSelected(level)}
            />
          ))}
        </View>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={t('checkIn.notePlaceholder')}
          placeholderTextColor={theme.colors.textMuted}
          multiline
          style={[
            styles.note,
            theme.typography.body,
            {
              backgroundColor: theme.colors.surfaceAlt,
              borderColor: theme.colors.border,
              color: theme.colors.text,
            },
          ]}
        />
        <Button
          label={t('checkIn.save')}
          onPress={save}
          disabled={selected === null}
          style={styles.save}
        />
        {justSaved ? (
          <View style={styles.saved}>
            <Text variant="bodyStrong" color="success" center>
              {t('checkIn.savedTitle')}
            </Text>
            <Text variant="caption" color="textMuted" center>
              {t('checkIn.savedMessage')}
            </Text>
          </View>
        ) : null}
      </Card>

      <Text variant="title" style={styles.section}>
        {t('trend.title')}
      </Text>
      <Card elevation="sm">
        {hasData ? (
          <MoodTrendChart data={trend} width={chartWidth} locale={i18n.language} />
        ) : (
          <Text variant="body" color="textMuted">
            {t('trend.empty')}
          </Text>
        )}
      </Card>

      <Text variant="title" style={styles.section}>
        {t('history.title')}
      </Text>
      {entries.length === 0 ? (
        <Text variant="body" color="textMuted">
          {t('history.empty')}
        </Text>
      ) : (
        <Card elevation="sm" style={styles.history}>
          {entries.slice(0, 20).map((entry, index) => (
            <View
              key={entry.id}
              style={[
                styles.historyRow,
                index > 0 && {
                  borderTopColor: theme.colors.border,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <MoodFace level={entry.level} size={36} />
              <View style={styles.historyText}>
                <Text variant="bodyStrong">{t(`levels.${entry.level}`)}</Text>
                {entry.note ? (
                  <Text variant="caption" color="textMuted">
                    {entry.note}
                  </Text>
                ) : null}
              </View>
              <Text variant="caption" color="textMuted">
                {formatDateTime(new Date(entry.createdAt), i18n.language)}
              </Text>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  faces: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  note: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 72,
    textAlignVertical: 'top',
    marginTop: 16,
  },
  save: { marginTop: 16 },
  saved: { marginTop: 16, gap: 2 },
  section: { marginTop: 28, marginBottom: 12 },
  history: { gap: 0 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  historyText: { flex: 1, gap: 2 },
});
