import { Tabs } from 'expo-router';
import { Platform, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../src/lib/ThemeContext';

const TABS: Record<string, { label: string; emoji: string }> = {
  index:      { label: 'Home',       emoji: '🏠' },
  bills:      { label: 'Bills',      emoji: '🧾' },
  categories: { label: 'Categories', emoji: '🏷️' },
  persons:    { label: 'Persons',    emoji: '👥' },
  statements: { label: 'Statements', emoji: '🗄️' },
  settings:   { label: 'Settings',   emoji: '⚙️' },
};

function CustomTabBar({ state, navigation }: any) {
  const { colors: C } = useTheme();
  return (
    <View style={{
      backgroundColor: C.surface,
      borderTopWidth: 1,
      borderTopColor: C.glassHighlight,
      paddingBottom: Platform.OS === 'ios' ? 20 : 8,
      paddingTop: 8,
      paddingHorizontal: 8,
      ...(Platform.OS === 'web'
        ? {
            backdropFilter: 'blur(22px) saturate(180%)',
            WebkitBackdropFilter: 'blur(22px) saturate(180%)',
            boxShadow: '0 -8px 28px rgba(0, 0, 0, 0.25)',
          }
        : {}),
    }}>
      <View style={{
        flexDirection: 'row',
        width: '100%',
        maxWidth: Platform.OS === 'web' ? 960 : undefined,
        alignSelf: 'center',
        justifyContent: 'space-around',
        alignItems: 'center',
      }}>
        {state.routes.map((route: any, idx: number) => {
          const focused = state.index === idx;
          const meta = TABS[route.name] || { label: route.name, emoji: '•' };
          return (
            <TouchableOpacity
              key={route.key}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 6,
                marginHorizontal: 2,
                borderRadius: 12,
                backgroundColor: focused ? C.accentBg : 'transparent',
              }}
            >
              <Text style={{ fontSize: 18, lineHeight: 22, opacity: focused ? 1 : 0.65 }}>{meta.emoji}</Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 11,
                  lineHeight: 14,
                  fontWeight: focused ? '700' : '500',
                  color: focused ? C.accent : C.text3,
                  marginTop: 3,
                }}
              >
                {meta.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="bills" />
      <Tabs.Screen name="categories" />
      <Tabs.Screen name="persons" />
      <Tabs.Screen name="statements" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
