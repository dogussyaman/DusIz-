import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { ComponentMetrics, RadiusTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export function AvatarView({
  displayName,
  imageUrl,
  size = ComponentMetrics.avatarMedium,
}: {
  displayName: string | null;
  imageUrl?: string | null;
  size?: number;
}): React.JSX.Element {
  const theme = useAppTheme();

  const initials = (() => {
    const cleaned = displayName?.trim();
    if (!cleaned) {
      return '?';
    }
    return cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  })();

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          backgroundColor: theme.colors.elevatedSurface,
          borderColor: theme.colors.subtleBorder,
        },
      ]}
    >
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.image} />
      ) : (
        <Text
          style={[TypographyTokens.headline, { color: theme.colors.secondaryAccent }]}
        >
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
