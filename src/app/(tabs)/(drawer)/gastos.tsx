import MovementList from '@/components/movements/movement-list';
import { Screen } from '@/components/ui/screen';
import { useGastos } from '@/utils/db/movement-repository';
import { useEffect } from 'react';

export default function Gastos() {
  const gastos = useGastos();

  useEffect(() => {
    console.log("Gastos cargados:", gastos);
  }, [gastos]);

  return (
    <Screen padded={false} withTabBar={false}>
      <MovementList movements={gastos} />
    </Screen>
  );
}
