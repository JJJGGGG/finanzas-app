import { db } from '@/db/client';
import { deletemes } from '@/db/schema';
import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    (async () => {
      await db.insert(deletemes).values({title: '1'})
      const data = await db.select().from(deletemes);
      console.log(data)

    })()
  }, [])

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        tabBarStyle: [
          styles.tabBar,
          {
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom > 0 ? insets.bottom - 5 : 0,
          }
        ],
      }}
    >
      {/* Left Tab Screen */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
        }}
      />

      <Tabs.Screen
        name="agent-trigger"
        options={{
          title: '',
          tabBarButton: (props) => (
            <Pressable
              style={[
                styles.centerTabWrapper, 
                props.style,
                { bottom: insets.bottom / 2 }
              ]}
              onPress={() => {
                router.push('/agent-chat-modal');
              }}
            >
              <View style={styles.centerButton}>
                <Text style={styles.buttonText}>🎙️</Text>
              </View>
            </Pressable>
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#ffffff',
    left: 0,
    right: 0,
    bottom: 0,
  },
  centerTabWrapper: {
    top: -15, 
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.27,
    shadowRadius: 4.65,
  },
  buttonText: {
    fontSize: 24,
  },
});
