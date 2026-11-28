import { InlineBanner } from '@/components/ui/inline-banner';
import { useT } from '@/i18n';
import { color, space } from '@/theme';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useMovements } from '../hooks';
import { MovementList } from './movement-list';

/**
 * The movement list with its loading and error states. If the first load fails there is nothing
 * to show, so the error replaces the list; if a later refetch fails, the loaded rows stay below it.
 */
export function MovementsView() {
  const t = useT();
  const { data, isLoading, isLoadingError, isRefetchError, isFetching, refetch } = useMovements();
  const errorBanner = (
    <View style={styles.banner}>
      <InlineBanner tone="danger" message={t.movements.loadError} actionLabel={t.movements.retry} onAction={() => refetch()} />
    </View>
  );

  if (isLoading || (isLoadingError && isFetching)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={color.text.accent} accessibilityLabel={t.movements.loading} />
      </View>
    );
  }

  if (isLoadingError) return errorBanner;

  return (
    <View style={styles.root}>
      {isRefetchError && errorBanner}
      <MovementList movements={data} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  banner: { padding: space[4] },
});
