import { EmptyState } from '@/components/ui/empty-state';
import { Screen } from '@/components/ui/screen';
import { useT } from '@/i18n';

export default function Index() {
  const t = useT();
  return (
    <Screen>
      <EmptyState icon="piggy-bank-outline" title={t.screens.savings} description={t.screens.underConstruction} />
    </Screen>
  );
}
