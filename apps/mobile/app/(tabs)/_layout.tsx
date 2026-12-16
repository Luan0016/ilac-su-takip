import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useThemeColors } from '@/src/components/ui';

type IconName = SymbolViewProps['name'];

const TABS: { name: string; key: string; icon: IconName }[] = [
  { name: 'index', key: 'tabs.today', icon: { ios: 'sun.max', android: 'today', web: 'today' } },
  { name: 'medications', key: 'tabs.medications', icon: { ios: 'pills', android: 'medication', web: 'medication' } },
  { name: 'water', key: 'tabs.water', icon: { ios: 'drop', android: 'water_drop', web: 'water_drop' } },
  { name: 'history', key: 'tabs.history', icon: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' } },
  { name: 'settings', key: 'tabs.settings', icon: { ios: 'gearshape', android: 'settings', web: 'settings' } },
];

export default function TabLayout() {
  const c = useThemeColors();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.tint,
        tabBarInactiveTintColor: c.tabIconDefault,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' }, // 11 fits "Medications" on a 360px-wide phone
        headerStyle: { backgroundColor: c.background },
        headerShadowVisible: false,
        headerTitleStyle: { fontSize: 20, fontWeight: '800', color: c.text },
      }}>
      {TABS.map(({ name, key, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(key),
            // The medications stack draws its own header (with back navigation); avoid a second one.
            headerShown: name !== 'medications',
            tabBarIcon: ({ color }) => <SymbolView name={icon} tintColor={color} size={26} />,
          }}
        />
      ))}
    </Tabs>
  );
}
