import { MovementSelectSchema } from '@/db/schema';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DataTable, Text } from 'react-native-paper';
import { SafeAreaView } from "react-native-safe-area-context";
import z from 'zod';

type GastosTableProps = {
  gastos: z.infer<typeof MovementSelectSchema>[];
}

export default function GastosTable({ gastos }: GastosTableProps) {
  const [page, setPage] = useState(0);
  const [itemsPerPage] = useState(1);

  const from = itemsPerPage * page;
  const to = Math.min(gastos.length, itemsPerPage * (page + 1));

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']}>
      <View>
        <DataTable >
          
          {/* Encabezado con mayor contraste */}
          <DataTable.Header >
            <DataTable.Title >
              <Text >Nombre</Text>
            </DataTable.Title>
            <DataTable.Title >
              <Text >Categoría</Text>
            </DataTable.Title>
            <DataTable.Title numeric >
              <Text >Monto</Text>
            </DataTable.Title>
            <DataTable.Title >
              <Text >Fecha</Text>
            </DataTable.Title>
            <DataTable.Title >
              <Text >Acciones</Text>
            </DataTable.Title>
          </DataTable.Header>

          {/* Filas con Padding y Texto Oscuro */}
          {gastos.slice(from, to).map((item) => (
            <DataTable.Row key={item.id} >
              <DataTable.Cell >
                <Text>{item.name}</Text>
              </DataTable.Cell>
              <DataTable.Cell >
                <Text>{item.category}</Text>
              </DataTable.Cell>
              
              <DataTable.Cell numeric >
                <Text style={[{ color: item.amount < 0 ? '#d32f2f' : '#2e7d32' }]}>
                  {item.amount}
                </Text>
              </DataTable.Cell>
              
              <DataTable.Cell >
                <Text >{item.date}</Text>
              </DataTable.Cell>
              <DataTable.Cell >
                <Text >WIP</Text>
              </DataTable.Cell>
            </DataTable.Row>
          ))}

          {gastos.length > 0 && (
            <DataTable.Pagination
              page={page}
              numberOfPages={Math.ceil(gastos.length / itemsPerPage)}
              onPageChange={(newPage) => setPage(newPage)}
              label={`${from + 1}-${to} de ${gastos.length}`}
              showFastPaginationControls
              numberOfItemsPerPageList={[itemsPerPage]}
              numberOfItemsPerPage={itemsPerPage}
            />
          )}
        </DataTable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  tableWrapper: {
    flex: 1, 
    paddingHorizontal: 12,
  },
  table: {
    flex: 1,
    width: '100%',
  },
  header: {
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 2, // Línea divisoria más gruesa para el header
    borderBottomColor: '#ccc',
    height: 56,
  },
  // ⚡ SE SOLUCIONA EL CONTRASTE (FADED) DEL HEADER
  headerText: {
    fontWeight: 'bold',
    color: '#1a1a1a', // Negro sólido de alto contraste
    fontSize: 12,
  },
  // ⚡ SE SOLUCIONA EL PADDING ENTRE FILAS Y CONTRASTE
  row: {
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingVertical: 12, // 👈 Inyecta espacio arriba y abajo del contenido de la celda
    minHeight: 60, // 👈 Garantiza que la fila sea más alta y espaciosa
  },
  cellText: {
    color: '#2d3748', // Gris muy oscuro/azul pizarra (No deslavado)
    fontSize: 12,
  },
  amountText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  colName: { flex: 2 },
  colCategory: { flex: 1.5 },
  colAmount: { flex: 1.2 },
  colDate: { flex: 1.5 },
  colActions: { flex: 1 },
});
