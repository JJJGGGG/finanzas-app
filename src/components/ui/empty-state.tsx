import { color, space } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './app-text';

type EmptyStateProps = {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  description?: string;
};

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <View style={styles.root}>
      <MaterialCommunityIcons name={icon} size={40} color={color.text.tertiary} />
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      {description && (
        <AppText variant="body" tone="secondary" style={styles.center}>
          {description}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[2], padding: space[6] },
  center: { textAlign: 'center' },
});
