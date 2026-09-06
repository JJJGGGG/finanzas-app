
import GastosTable from '@/components/gastos-table';
import { useGastos } from '@/utils/db/movement-repository';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

export default function Index() {
  const gastos = useGastos();

  useEffect(() => {
    console.log("Gastos cargados:", gastos);
  }, [gastos]);

  return (
    <View style={styles.container}>
      <GastosTable gastos={gastos} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
