import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useTheme } from '../../src/lib/ThemeContext';

export default function TabsLayout() {
  const { colors: C } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopWidth: 0.5,
          borderTopColor: C.border,
          paddingBottom: Platform.OS === 'ios' ? 20 : 6,
          height: Platform.OS === 'ios' ? 84 : 64,
        },
        tabBarActiveTintColor:   C.accent,
        tabBarInactiveTintColor: C.text3,
        tabBarLabelStyle: { fontSize: 9, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index"      options={{ tabBarLabel: '🏠 Home' }} />
      <Tabs.Screen name="bills"      options={{ tabBarLabel: '🧾 Bills' }} />
      <Tabs.Screen name="categories" options={{ tabBarLabel: '🏷️ Categories' }} />
      <Tabs.Screen name="persons"    options={{ tabBarLabel: '👥 Persons' }} />
      <Tabs.Screen name="statements" options={{ tabBarLabel: '🗄️ Statements' }} />
      <Tabs.Screen name="settings"   options={{ tabBarLabel: '⚙️ Settings' }} />
    </Tabs>
  );
}
