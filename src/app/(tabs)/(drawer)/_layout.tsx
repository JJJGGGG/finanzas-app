import { PrivacyHeaderActions } from '@/components/privacy/privacy-controls';
import { LanguageToggle } from '@/components/settings/language-toggle';
import { Button } from '@/components/ui/button';
import { router } from 'expo-router';
import { useT } from '@/i18n';
import { color, space, type } from '@/theme';
import { Drawer, DrawerContentComponentProps, DrawerContentScrollView, DrawerItemList } from 'expo-router/drawer';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function DrawerContent(props: DrawerContentComponentProps) {
  const insets = useSafeAreaInsets();
  const t = useT();
  return (
    <View style={styles.root}>
      <DrawerContentScrollView {...props}>
        <DrawerItemList {...props} />
      </DrawerContentScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space[4] }]}>
        {__DEV__ && (
          <Button variant="tertiary" icon="flask-outline" label={t.whisperBench.open} onPress={() => router.push('/whisper-bench')} />
        )}
        <LanguageToggle />
      </View>
    </View>
  );
}

export default function DrawerLayout() {
  const t = useT();

  return (
    <Drawer
      drawerContent={(props) => <DrawerContent {...props} />}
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
      <Drawer.Screen name="index" options={{ title: t.screens.home }} />
      <Drawer.Screen name="balance" options={{ title: t.screens.balance }} />
      <Drawer.Screen name="ingresos" options={{ title: t.screens.income }} />
      <Drawer.Screen name="gastos" options={{ title: t.screens.expenses }} />
      <Drawer.Screen name="compras-planeadas" options={{ title: t.screens.plannedPurchases }} />
      <Drawer.Screen name="gastos-recurrentes" options={{ title: t.screens.recurringExpenses }} />
      <Drawer.Screen name="ahorros" options={{ title: t.screens.savings }} />
    </Drawer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  footer: {
    paddingHorizontal: space[4],
    paddingTop: space[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border.subtle,
  },
});
