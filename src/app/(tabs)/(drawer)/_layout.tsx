import { LanguageToggle } from '@/components/ui/language-toggle';
import { PrivacyHeaderActions } from '@/components/ui/privacy-controls';
import { useLanguageSetting } from '@/hooks/use-language-setting';
import { useMaskSetting } from '@/hooks/use-mask-setting';
import { useT } from '@/i18n';
import { color, space, type } from '@/theme';
import { Drawer, DrawerContentComponentProps, DrawerContentScrollView, DrawerItemList } from 'expo-router/drawer';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function HeaderActions() {
  const { masked, setMasked } = useMaskSetting();
  return <PrivacyHeaderActions masked={masked} onChange={setMasked} />;
}

function DrawerContent(props: DrawerContentComponentProps) {
  const insets = useSafeAreaInsets();
  const { language, setLanguage } = useLanguageSetting();
  return (
    <View style={styles.root}>
      <DrawerContentScrollView {...props}>
        <DrawerItemList {...props} />
      </DrawerContentScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space[4] }]}>
        <LanguageToggle language={language} onChange={setLanguage} />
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
        headerRight: () => <HeaderActions />,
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
