import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SpacingTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export function CustomNavigationHeader({
  title,
  subtitle,
  trailing,
}: {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
}): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={styles.row}>
      <View style={styles.titles}>
        <Text style={[TypographyTokens.title1, { color: theme.colors.primaryText }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ?? null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  titles: {
    flex: 1,
    gap: SpacingTokens.xxs,
  },
});
