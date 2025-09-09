import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigator';
import { useEffect } from 'react';
import { initializeDatabase } from './src/services/db';
import { AuthProvider } from './src/context/AuthContext';

export default function App() {
  useEffect(() => {
    initializeDatabase();
  }, []);

  return (
    <AuthProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
