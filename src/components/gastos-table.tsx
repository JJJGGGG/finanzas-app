import { MovementSelectSchema } from '@/db/schema';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DataTable, IconButton, Menu, Text } from 'react-native-paper';
import { SafeAreaView } from "react-native-safe-area-context";
import z from 'zod';

type GastosTableProps = {
  gastos: z.infer<typeof MovementSelectSchema>[];
}

export default function GastosTable({ gastos }: GastosTableProps) {
  const [page, setPage] = useState(0);
  const [itemsPerPage] = useState(10);

  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);

  const from = itemsPerPage * page;
  const to = Math.min(gastos.length, itemsPerPage * (page + 1));

  function openMenu(id: number) {
    setActiveMenuId(id)
  }

  function closeMenu() {
    setActiveMenuId(null);
  }

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']}>
      <View>
        <DataTable >
          <DataTable.Header >
            <DataTable.Title >
              <Text >Fecha</Text>
            </DataTable.Title>
            <DataTable.Title >
              <Text >Nombre</Text>
            </DataTable.Title>
            <DataTable.Title numeric >
              <Text >Monto</Text>
            </DataTable.Title>
            <DataTable.Title ><></>
            </DataTable.Title>
          </DataTable.Header>

          {gastos.slice(from, to).map((item) => (
            <DataTable.Row key={item.id} >
              <DataTable.Cell
                  style={styles.colDate}>
                <Text>{item.date}</Text>
              </DataTable.Cell>
              <DataTable.Cell
                  style={styles.colName}>
                <Text>{item.name}</Text>
              </DataTable.Cell>              
              <DataTable.Cell numeric
                  style={styles.colAmount}
              >
                <Text style={[{ color: item.amount < 0 ? '#d32f2f' : '#2e7d32' }]}>
                  {item.amount}
                </Text>
              </DataTable.Cell>              
              <DataTable.Cell 
                style={styles.colActions}
              >
                <Menu
                  visible={activeMenuId === item.id}
                  onDismiss={closeMenu}
                  anchor={
                    <IconButton
                      icon="dots-vertical"
                      size={16}
                      onPress={() => openMenu(item.id)}
                    />
                  }
                >
                  <Menu.Item 
                    leadingIcon="pencil"
                    title="Editar" 
                  />
                  <Menu.Item 
                    leadingIcon="delete"
                    title="Eliminar" 
                  />
                </Menu>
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
  colName: { 
    flex: 3.2,
  },      
  colAmount: { 
    flex: 1,
  },
  colDate: { 
    flex: 1.4,
  },
  colActions: { 
    flex: 0.5,
    alignItems: 'flex-end',
  },   
});