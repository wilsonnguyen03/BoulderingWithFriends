import Tabs from 'expo-router/js-tabs';

import { TabBar } from '@/components/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={() => <TabBar />} screenOptions={{ headerShown: false, animation: 'none' }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="feed" />
    </Tabs>
  );
}
