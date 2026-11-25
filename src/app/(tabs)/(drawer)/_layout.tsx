import { PrivacyHeaderActions } from '@/components/privacy/privacy-controls';
import { color, type } from '@/theme';
import { Drawer } from 'expo-router/drawer';

export default function DrawerLayout() {
  return (
    <Drawer
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: color.surface.default },
        headerTintColor: color.text.primary,
        headerTitleStyle: type.heading,
        headerRight: () => <PrivacyHeaderActions />,
        drawerActiveTintColor: color.text.accent,
        drawerActiveBackgroundColor: color.status.success.surface,
        drawerInactiveTintColor: color.text.secondary,
        drawerLabelStyle: type.label,
        drawerStyle: { backgroundColor: color.surface.default },
        overlayColor: color.scrim,
      }}
    >
      <Drawer.Screen name="index" options={{ title: 'Inicio' }} />
      <Drawer.Screen name="balance" options={{ title: 'Balance' }} />
      <Drawer.Screen name="ingresos" options={{ title: 'Ingresos' }} />
      <Drawer.Screen name="gastos" options={{ title: 'Gastos' }} />
      <Drawer.Screen name="compras-planeadas" options={{ title: 'Compras planeadas' }} />
      <Drawer.Screen name="gastos-recurrentes" options={{ title: 'Gastos recurrentes' }} />
      <Drawer.Screen name="ahorros" options={{ title: 'Ahorros' }} />
    </Drawer>
  );
}
