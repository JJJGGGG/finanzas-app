import { Drawer } from 'expo-router/drawer';

export default function TabLayout() {
  return (
    <Drawer
     screenOptions={{ headerShown: true }}
    >
      {/* Left Tab Screen */}
      <Drawer.Screen
        name="index"
        options={{
          title: 'Inicio',
        }}
      />
      <Drawer.Screen
        name="balance"
        options={{
          title: 'Balance',
        }}
      />
      <Drawer.Screen
        name="ingresos"
        options={{
          title: 'Ingresos',
        }}
      />
      <Drawer.Screen
        name="gastos"
        options={{
          title: 'Gastos',
        }}
      />
      <Drawer.Screen
        name="compras-planeadas"
        options={{
          title: 'Compras planeadas',
        }}
      />
      <Drawer.Screen
        name="gastos-recurrentes"
        options={{
          title: 'Gastos recurrentes',
        }}
      />
      <Drawer.Screen
        name="ahorros"
        options={{
          title: 'Ahorros',
        }}
      />
    </Drawer>
  );
}
