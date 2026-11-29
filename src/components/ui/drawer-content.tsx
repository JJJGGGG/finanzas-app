import { DrawerFooter, type VersionInfo } from '@/components/ui/drawer-footer';
import { Language } from '@/domain/language';
import { DrawerContentComponentProps, DrawerContentScrollView, DrawerItemList } from 'expo-router/drawer';
import { StyleSheet, View } from 'react-native';

type DrawerContentProps = DrawerContentComponentProps & {
  language: Language;
  onLanguageChange: (language: Language) => Promise<void>;
  versionInfo: VersionInfo;
};

/** The drawer: the screen links and the footer with the language toggle and the version line. */
export function DrawerContent({ language, onLanguageChange, versionInfo, ...props }: DrawerContentProps) {
  return (
    <View style={styles.root}>
      <DrawerContentScrollView {...props}>
        <DrawerItemList {...props} />
      </DrawerContentScrollView>
      <DrawerFooter language={language} onLanguageChange={onLanguageChange} versionInfo={versionInfo} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
