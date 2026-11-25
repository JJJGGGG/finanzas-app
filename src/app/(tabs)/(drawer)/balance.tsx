import { EmptyState } from '@/components/ui/empty-state';
import { Screen } from '@/components/ui/screen';

export default function Index() {
  return (
    <Screen>
      <EmptyState icon="scale-balance" title="Balance" description="Esta sección está en construcción." />
    </Screen>
  );
}
