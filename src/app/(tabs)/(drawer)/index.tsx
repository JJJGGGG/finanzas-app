import { EmptyState } from '@/components/ui/empty-state';
import { Screen } from '@/components/ui/screen';

export default function Index() {
  return (
    <Screen>
      <EmptyState icon="home-outline" title="Inicio" description="Esta sección está en construcción." />
    </Screen>
  );
}
