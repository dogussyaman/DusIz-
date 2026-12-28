import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppConstants } from '@/core/constants/appConstants';
import {
  CustomNavigationHeader,
  CustomTextEditor,
  CustomTextField,
  GlassCard,
  PrimaryButton,
  ScreenBackground,
  SecondaryButton,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { AppError } from '@/core/errorHandling/appError';
import type { DreamDraft, DreamMood } from '@/domain/models';
import { useDreams } from '@/features/dreams/DreamsContext';
import { useDreamDraft } from './DreamDraftContext';
import { validateDreamDraft, type DreamValidationError } from './dreamValidation';

const MOOD_OPTIONS: DreamMood[] = [
  'calm',
  'curious',
  'joyful',
  'mysterious',
  'reflective',
  'anxious',
];

const DREAM_TEMPLATES: { key: string; mood: DreamMood }[] = [
  { key: 'flying', mood: 'joyful' },
  { key: 'water', mood: 'calm' },
  { key: 'oldPlace', mood: 'reflective' },
  { key: 'chased', mood: 'anxious' },
];

function validationMessageKey(error: DreamValidationError): string {
  switch (error) {
    case 'titleTooShort':
      return 'dreamEntry.validationTitleTooShort';
    case 'titleTooLong':
      return 'dreamEntry.validationTitleTooLong';
    case 'contentTooShort':
      return 'dreamEntry.validationContentTooShort';
    case 'contentTooLong':
      return 'dreamEntry.validationContentTooLong';
  }
}

export function DreamEntryScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ dreamId?: string }>();
  const editingDreamId = typeof params.dreamId === 'string' ? params.dreamId : undefined;

  const { createDream, updateDream, getDreamById } = useDreams();
  const { draft: persistedDraft, setDraft: setPersistedDraft, resetDraft } = useDreamDraft();

  const existingDream = useMemo(
    () => (editingDreamId ? getDreamById(editingDreamId) : undefined),
    [editingDreamId, getDreamById],
  );
  const isEditing = Boolean(existingDream);

  // Keep edit-mode edits isolated so the user's unrelated new-dream draft stays intact.
  const [editDraft, setEditDraft] = useState<DreamDraft>(() =>
    existingDream
      ? {
          title: existingDream.title,
          content: existingDream.content,
          mood: existingDream.mood,
        }
      : { title: '', content: '', mood: 'calm' },
  );
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeDraft = isEditing ? editDraft : persistedDraft;
  const updateDraft = (updater: (prev: DreamDraft) => DreamDraft) => {
    setErrorMessage(null);
    if (isEditing) {
      setEditDraft(updater);
    } else {
      setPersistedDraft(updater);
    }
  };

  const handleSave = async () => {
    const validation = validateDreamDraft(activeDraft);
    if (!validation.isValid && validation.error) {
      setErrorMessage(t(validationMessageKey(validation.error)));
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    try {
      if (isEditing && existingDream) {
        const updated = await updateDream({
          id: existingDream.id,
          title: validation.normalizedTitle,
          content: validation.normalizedContent,
          mood: activeDraft.mood,
        });
        router.replace({
          pathname: '/analysis/[dreamId]',
          params: { dreamId: updated.id },
        });
      } else {
        const saved = await createDream({
          title: validation.normalizedTitle,
          content: validation.normalizedContent,
          mood: activeDraft.mood,
        });
        resetDraft();
        router.replace({
          pathname: '/analysis/[dreamId]',
          params: { dreamId: saved.id },
        });
      }
    } catch (error) {
      setErrorMessage(
        error instanceof AppError ? error.userMessage : AppError.unknown().userMessage,
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScreenBackground>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: SpacingTokens.md,
            paddingBottom: insets.bottom + SpacingTokens.xxl,
          },
        ]}
      >
        <CustomNavigationHeader
          title={isEditing ? t('dreamEntry.editTitle') : t('dreamEntry.title')}
          subtitle={t('dreamEntry.subtitle')}
        />

        {!isEditing ? (
          <View style={styles.moodSection}>
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
              {t('dreamEntry.templatesLabel')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.moodRow}
            >
              {DREAM_TEMPLATES.map((tpl) => (
                <Pressable
                  key={tpl.key}
                  accessibilityRole="button"
                  onPress={() => {
                    const applyTemplate = () =>
                      updateDraft(() => ({
                        title: t(`dreamEntry.templates.${tpl.key}.title`),
                        content: t(`dreamEntry.templates.${tpl.key}.content`),
                        mood: tpl.mood,
                      }));

                    if (
                      activeDraft.title.trim().length > 0 ||
                      activeDraft.content.trim().length > 0
                    ) {
                      Alert.alert(
                        t('dreamEntry.replaceDraftTitle'),
                        t('dreamEntry.replaceDraftMessage'),
                        [
                          { text: t('common.cancel'), style: 'cancel' },
                          { text: t('dreamEntry.applyTemplate'), onPress: applyTemplate },
                        ],
                      );
                    } else {
                      applyTemplate();
                    }
                  }}
                  style={[
                    styles.moodChip,
                    {
                      backgroundColor: theme.colors.softLavenderSurface,
                      borderColor: theme.colors.subtleBorder,
                    },
                  ]}
                >
                  <Text
                    style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}
                  >
                    {t(`dreamEntry.templates.${tpl.key}.chip`)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.moodSection}>
          <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
            {t('dreamEntry.moodLabel')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.moodRow}
          >
            {MOOD_OPTIONS.map((mood) => {
              const selected = activeDraft.mood === mood;
              return (
                <Pressable
                  key={mood}
                  onPress={() => updateDraft((prev) => ({ ...prev, mood }))}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[
                    styles.moodChip,
                    {
                      backgroundColor: selected
                        ? theme.colors.darkPill
                        : theme.colors.cardBackground,
                      borderColor: selected
                        ? theme.colors.darkPill
                        : theme.colors.subtleBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      TypographyTokens.caption,
                      {
                        color: selected
                          ? theme.colors.onDarkPill
                          : theme.colors.primaryText,
                      },
                    ]}
                  >
                    {t(`mood.${mood}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <GlassCard>
          <View style={styles.form}>
            <CustomTextField
              label={t('dreamEntry.draftTitleLabel')}
              placeholder={t('dreamEntry.draftTitlePlaceholder')}
              value={activeDraft.title}
              onChangeText={(title) => updateDraft((prev) => ({ ...prev, title }))}
            />
            <CustomTextEditor
              label={t('dreamEntry.draftContentLabel')}
              placeholder={t('dreamEntry.draftContentPlaceholder')}
              value={activeDraft.content}
              onChangeText={(content) => updateDraft((prev) => ({ ...prev, content }))}
            />
          </View>
        </GlassCard>

        {errorMessage ? (
          <GlassCard padding={SpacingTokens.sm}>
            <Text style={[TypographyTokens.footnote, { color: theme.colors.error }]}>
              {errorMessage}
            </Text>
          </GlassCard>
        ) : null}

        <View style={styles.actions}>
          <PrimaryButton
            title={isEditing ? t('dreamEntry.updateButton') : t('dreamEntry.saveButton')}
            icon="checkmark-circle-outline"
            isLoading={isSaving}
            onPress={() => void handleSave()}
          />
          {!isEditing ? (
            <SecondaryButton
              title={t('dreamEntry.openAnalysisSkeleton')}
              icon="document-text-outline"
              onPress={() =>
                router.push({ pathname: '/analysis/[dreamId]', params: { dreamId: 'preview' } })
              }
            />
          ) : null}
        </View>

        <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
          {AppConstants.legal.interpretationDisclaimer}
        </Text>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: SpacingTokens.md,
    gap: SpacingTokens.lg,
  },
  moodSection: {
    gap: SpacingTokens.xs,
  },
  moodRow: {
    gap: SpacingTokens.xs,
  },
  moodChip: {
    paddingHorizontal: SpacingTokens.md,
    paddingVertical: SpacingTokens.xs,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  form: {
    gap: SpacingTokens.md,
  },
  actions: {
    gap: SpacingTokens.sm,
  },
});
