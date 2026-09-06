
import GastosTable from '@/components/gastos-table';
import { useGastos } from '@/utils/db/movement-repository';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

export default function Index() {
  const gastos = useGastos(); // Recuerda desestructurar si usas TanStack Query

  useEffect(() => {
    console.log("Gastos cargados:", gastos);
  }, [gastos]);

  return (
    // ✅ SOLUCIÓN: Agregamos flex: 1 para darle un tamaño real al contenedor padre
    <View style={styles.container}>
      <GastosTable gastos={gastos} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // ⚡ Esto obliga a la View a ocupar el 100% de la pantalla
    backgroundColor: '#fff',
  },
});
