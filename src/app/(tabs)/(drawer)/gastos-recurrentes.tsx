import { EmptyState } from '@/components/ui/empty-state';
import { Screen } from '@/components/ui/screen';
import { useT } from '@/i18n';

export default function Index() {
  const t = useT();
  return (
    <Screen>
      <EmptyState icon="calendar-sync-outline" title={t.screens.recurringExpenses} description={t.screens.underConstruction} />
    </Screen>
  );
}
