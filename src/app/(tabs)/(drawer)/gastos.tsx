import { Screen } from '@/components/ui/screen';
import { MovementsView } from '@/features/movements';

export default function Gastos() {
  return (
    <Screen padded={false} withTabBar={false}>
      <MovementsView />
    </Screen>
  );
}
