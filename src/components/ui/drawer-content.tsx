import { DrawerFooter } from '@/components/ui/drawer-footer';
import { Language } from '@/domain/language';
import { DrawerContentComponentProps, DrawerContentScrollView, DrawerItemList } from 'expo-router/drawer';
import { StyleSheet, View } from 'react-native';

type DrawerContentProps = DrawerContentComponentProps & {
  language: Language;
  onLanguageChange: (language: Language) => Promise<void>;
};

/** The drawer: the screen links and the footer with the language toggle. */
export function DrawerContent({ language, onLanguageChange, ...props }: DrawerContentProps) {
  return (
    <View style={styles.root}>
      <DrawerContentScrollView {...props}>
        <DrawerItemList {...props} />
      </DrawerContentScrollView>
      <DrawerFooter language={language} onLanguageChange={onLanguageChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
