import React from 'react';
import { View } from 'react-native';
import { ComponentMetrics, OpacityTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';

export function DividerView(): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View
      style={{
        width: '100%',
        height: ComponentMetrics.borderWidth,
        backgroundColor: theme.colors.subtleBorder,
        opacity: OpacityTokens.divider,
      }}
    />
  );
}
