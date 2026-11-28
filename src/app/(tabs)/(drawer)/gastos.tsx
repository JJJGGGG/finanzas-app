import { Screen } from '@/components/ui/screen';
import { MovementList, useMovements } from '@/features/movements';

export default function Gastos() {
  const { data: gastos } = useMovements();

  return (
    <Screen padded={false} withTabBar={false}>
      <MovementList movements={gastos} />
    </Screen>
  );
}
