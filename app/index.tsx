import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import LoginScreen from '@/app/login';

export default function IndexRoute() {
  const { user } = useAuth();

  if (user) {
    return <Redirect href="/(tabs)/map" />;
  }

  return <LoginScreen />;
}
