import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider as PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { testDatabaseConnection as testNetworkConnection } from './src/database/firebaseDatabase';
import { seedDatabase } from './src/database/seeds';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import AdminDashboard from './src/screens/AdminDashboard';
import UserDashboard from './src/screens/UserDashboard';
import SurveyScreen from './src/screens/SurveyScreen';
import QuestionnaireManager from './src/screens/QuestionnaireManager';
import ReportsScreen from './src/screens/ReportsScreen';
import { theme } from './src/styles/theme';

const Stack = createStackNavigator();

const paperTheme = {
  colors: {
    primary: theme.colors.primary, // Laranja VidaMais
    accent: theme.colors.secondary, // Azul VidaMais
    background: theme.colors.background,
    surface: theme.colors.surface,
    text: theme.colors.text,
    error: theme.colors.error,
  },
};

function AppNavigator() {
  const { user, loading } = useAuth();

  useEffect(() => {
    // Teste de conectividade Firebase
    const initializeApp = async () => {
      console.log('🚀 Inicializando aplicativo...');
      
      try {
        // Teste de conectividade Firebase via API
        const networkTest = await testNetworkConnection();
        console.log('✅ Conectividade Firebase OK:', networkTest);
        
        // Opcional: Popular banco com dados iniciais
        // await seedDatabase();
        
      } catch (error) {
        console.log('❌ Falha na conectividade de rede:', error.message);
        console.log('⚠️ Funcionando em modo offline');
      }
    };
    
    initializeApp();
  }, []);

  if (loading) {
    return (
      <View style={loadingStyles.container}>
        <Text style={loadingStyles.logo}>🏥 VivaMais</Text>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={loadingStyles.text}>Carregando...</Text>
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.primary, // Laranja VidaMais
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: theme.fonts.medium,
        },
      }}
    >
      {!user ? (
        <>
          <Stack.Screen 
            name="Login" 
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Register" 
            component={RegisterScreen}
            options={{ headerShown: false }}
          />
        </>
      ) : (() => {
        console.log('🚀 NAVEGAÇÃO - Verificando role do usuário:');
        console.log('👤 Usuário completo:', user);
        console.log('👑 Role:', user?.role);
        console.log('🔍 user.role === "admin"?', user?.role === 'admin');
        console.log('🔍 Tipo do role:', typeof user?.role);
        
        return user.role === 'admin';
      })() ? (
        <>
          <Stack.Screen 
            name="AdminDashboard" 
            component={AdminDashboard}
            options={{ 
              headerShown: false
            }}
          />
          <Stack.Screen 
            name="QuestionnaireManager" 
            component={QuestionnaireManager}
            options={{ 
              title: 'Gerenciar Questionários'
            }}
          />
          <Stack.Screen 
            name="Reports" 
            component={ReportsScreen}
            options={{ 
              title: 'Relatórios'
            }}
          />
          <Stack.Screen 
            name="Survey" 
            component={SurveyScreen}
            options={{ 
              title: 'Pesquisa de Satisfação'
            }}
          />
        </>
      ) : (
        <>
          <Stack.Screen 
            name="UserDashboard" 
            component={UserDashboard}
            options={{ 
              headerShown: false
            }}
          />
          <Stack.Screen 
            name="Survey" 
            component={SurveyScreen}
            options={{ 
              title: 'Pesquisa de Satisfação'
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

const loadingStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 20,
  },
  text: {
    marginTop: 15,
    fontSize: 18,
    color: theme.colors.text,
  },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={paperTheme}>
        <AuthProvider>
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        </AuthProvider>
        <StatusBar style="light" />
      </PaperProvider>
    </SafeAreaProvider>
  );
}
