import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet } from 'react-native';

import LandingScreen from '../screens/LandingScreen';
import SessionsScreen from '../screens/SessionsScreen';
import SessionDetailScreen from '../screens/SessionDetailScreen';
import PreferencesScreen from '../screens/PreferencesScreen';
import { Colors } from '../theme/colors';
import {
  MainTabParamList,
  RootStackParamList,
  SessionsStackParamList,
} from '../types';

// ---------------------------------------------------------------------------
// Sessions Stack (list → detail)
// ---------------------------------------------------------------------------

const SessionsStack = createNativeStackNavigator<SessionsStackParamList>();

function SessionsNavigator() {
  return (
    <SessionsStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: Colors.bgCard },
        headerTintColor: Colors.textPrimary,
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Colors.bgPrimary },
      }}
    >
      <SessionsStack.Screen
        name="SessionList"
        component={SessionsScreen}
        options={{ title: 'Charging Sessions' }}
      />
      <SessionsStack.Screen
        name="SessionDetail"
        component={SessionDetailScreen}
        options={{ title: 'Session Detail' }}
      />
    </SessionsStack.Navigator>
  );
}

// ---------------------------------------------------------------------------
// Main Tab Navigator
// ---------------------------------------------------------------------------

const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ color, size, focused }) => {
          const iconMap: Record<
            keyof MainTabParamList,
            { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }
          > = {
            Sessions: { active: 'flash', inactive: 'flash-outline' },
            Preferences: { active: 'settings', inactive: 'settings-outline' },
          };
          const icons = iconMap[route.name as keyof MainTabParamList];
          return (
            <Ionicons
              name={focused ? icons.active : icons.inactive}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Sessions" component={SessionsNavigator} />
      <Tab.Screen
        name="Preferences"
        component={PreferencesScreen}
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: Colors.bgCard },
          headerTintColor: Colors.textPrimary,
          headerTitleStyle: { fontWeight: '700', fontSize: 17 },
          headerShadowVisible: false,
          title: 'Charging Preferences',
        }}
      />
    </Tab.Navigator>
  );
}

// ---------------------------------------------------------------------------
// Root Stack (Landing → Main)
// ---------------------------------------------------------------------------

const Root = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Root.Navigator screenOptions={{ headerShown: false }}>
        <Root.Screen name="Landing" component={LandingScreen} />
        <Root.Screen name="Main" component={MainTabNavigator} />
      </Root.Navigator>
    </NavigationContainer>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.bgCard,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    paddingTop: 4,
    height: Platform.OS === 'ios' ? 84 : 64,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: Platform.OS === 'ios' ? 0 : 6,
  },
});
