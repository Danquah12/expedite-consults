import React from 'react';
import { Tabs } from 'expo-router';
import { BRAND_CONFIG } from '@vibeloop/shared';

/**
 * Main 5-Tab Navigation (SRS Section 2: Home, Discover, Create, Inbox, Profile)
 */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: BRAND_CONFIG.colors.background,
          borderTopColor: BRAND_CONFIG.colors.border,
          height: 60,
        },
        tabBarActiveTintColor: BRAND_CONFIG.colors.primary,
        tabBarInactiveTintColor: BRAND_CONFIG.colors.textMuted,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover' }} />
      <Tabs.Screen name="create" options={{ title: '+ Create' }} />
      <Tabs.Screen name="inbox" options={{ title: 'Inbox' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
