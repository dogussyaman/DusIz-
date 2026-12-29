import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '@/core/designSystem/components';
import { SpacingTokens } from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { DREAM_SYMBOLS } from '@/data/content/dreamSymbols';
import { useDreams } from '@/features/dreams/DreamsContext';

function normalize(value: string): string {
  return value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function DreamPatternInsightsCard(): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { dreams } = useDreams();

  const insights = useMemo(() => {
    const symbols = DREAM_SYMBOLS.map((symbol) => {
      const aliases = symbol.term.split('/').map((part) => normalize(part.trim()));
      const count = dreams.filter((dream) => {
        const text = normalize(dream.title + ' ' + dream.content);
        return aliases.some((alias) => alias.length > 1 && text.includes(alias));
      }).length;
      return { term: symbol.term, count };
    }).filter((item) => item.count >= 2).sort((a, b) => b.count - a.count).slice(0, 3);

    const moods = new Map<string, number>();
    for (const dream of dreams) {
      if (dream.mood) moods.set(dream.mood, (moods.get(dream.mood) ?? 0) + 1);
    }
    const topMood = [...moods.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
    return { symbols, topMood };
  }, [dreams]);

  return (
    <GlassCard padding={SpacingTokens.md}>
      <View style={styles.container}>
        <View style={styles.heading}>
          <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>{t('profile.dreamPatternsTitle')}</Text>
          <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>{t('profile.dreamPatternsCount', { count: dreams.length })}</Text>
        </View>
        {dreams.length === 0 ? (
          <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>{t('profile.dreamPatternsEmpty')}</Text>
        ) : (
          <>
            {insights.symbols.length > 0 ? (
              <View style={styles.symbolList}>
                {insights.symbols.map((item) => (
                  <View key={item.term} style={[styles.symbolPill, { backgroundColor: theme.colors.softLavenderSurface }]}>
                    <Text style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}>{item.term}</Text>
                    <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>{t('profile.dreamPatternRepeat', { count: item.count })}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>{t('profile.dreamPatternsNoRepeat')}</Text>
            )}
            {insights.topMood ? (
              <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                {t('profile.dreamPatternsMood', { mood: t('mood.' + insights.topMood[0]), count: insights.topMood[1] })}
              </Text>
            ) : null}
          </>
        )}
        <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>{t('profile.dreamPatternsDisclaimer')}</Text>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: { gap: SpacingTokens.sm },
  heading: { gap: 3 },
  symbolList: { flexDirection: 'row', flexWrap: 'wrap', gap: SpacingTokens.xs },
  symbolPill: { paddingHorizontal: SpacingTokens.sm, paddingVertical: SpacingTokens.xs, borderRadius: 20, gap: 2 },
});
