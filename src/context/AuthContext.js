import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authenticateUser } from '../database/firebaseDatabase';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshTokenTimeout, setRefreshTokenTimeout] = useState(null);

  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('@user');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        // Iniciar auto-refresh se temos refresh token
        if (parsedUser.refreshToken) {
          scheduleTokenRefresh(parsedUser.refreshToken);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
    } finally {
      setLoading(false);
    }
  };

  // Função para renovar o access token
  const refreshAccessToken = async (refreshToken) => {
    try {
      console.log('🔄 Renovando access token...');
      
      const response = await fetch('http://192.168.1.100:3000/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken })
      });

      if (!response.ok) {
        throw new Error(`Erro ao renovar token: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success && data.accessToken) {
        console.log('✅ Access token renovado com sucesso!');
        
        // Atualizar o usuário com o novo access token
        const updatedUser = { ...user, token: data.accessToken };
        await AsyncStorage.setItem('@user', JSON.stringify(updatedUser));
        await AsyncStorage.setItem('@token', data.accessToken);
        await AsyncStorage.setItem('token', data.accessToken);
        
        setUser(updatedUser);
        
        // Agendar próximo refresh (50 minutos, pois o token expira em 1 hora)
        scheduleTokenRefresh(refreshToken);
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('❌ Erro ao renovar token:', error);
      // Se falhar, fazer logout
      await signOut();
      return false;
    }
  };

  // Função para agendar o refresh automático
  const scheduleTokenRefresh = (refreshToken) => {
    // Limpar timeout anterior se existir
    if (refreshTokenTimeout) {
      clearTimeout(refreshTokenTimeout);
    }

    // Agendar refresh em 50 minutos (token expira em 1 hora)
    const timeout = setTimeout(() => {
      refreshAccessToken(refreshToken);
    }, 50 * 60 * 1000);

    setRefreshTokenTimeout(timeout);
  };

  const signIn = async (username, password) => {
    try {
      const userData = await authenticateUser(username, password);
      console.log('🔑 Resposta completa da autenticação:', userData);
      
      if (userData && userData.success) {
        const user = userData.user;
        const accessToken = userData.accessToken || userData.token;
        const refreshToken = userData.refreshToken;
        
        console.log('👤 Dados do usuário logado:', user);
        console.log('👑 Role do usuário:', user.role);
        console.log('🔍 É admin?', user.role === 'admin');
        console.log('🔑 Access Token recebido:', accessToken ? 'SIM' : 'NÃO');
        console.log('🔄 Refresh Token recebido:', refreshToken ? 'SIM' : 'NÃO');
        
        // Salvar usuário com tokens
        const userWithTokens = { 
          ...user, 
          token: accessToken,
          refreshToken: refreshToken || userData.token // fallback para compatibilidade
        };
        
        await AsyncStorage.setItem('@user', JSON.stringify(userWithTokens));
        await AsyncStorage.setItem('@token', accessToken);
        await AsyncStorage.setItem('token', accessToken);
        await AsyncStorage.setItem('refreshToken', refreshToken || accessToken);
        await AsyncStorage.setItem('userId', user.id);
        
        console.log('💾 Tokens salvos no storage');
        
        setUser(userWithTokens);
        
        // Agendar auto-refresh se temos refresh token
        if (refreshToken) {
          scheduleTokenRefresh(refreshToken);
        }
        
        return { success: true };
      }
      return { success: false, error: 'Usuário ou senha inválidos' };
    } catch (error) {
      console.error('Erro ao fazer login:', error);
      return { success: false, error: 'Erro ao fazer login' };
    }
  };

  const signOut = async () => {
    try {
      // Limpar timeout de refresh
      if (refreshTokenTimeout) {
        clearTimeout(refreshTokenTimeout);
      }

      await AsyncStorage.removeItem('@user');
      await AsyncStorage.removeItem('@token');
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('refreshToken');
      await AsyncStorage.removeItem('userId');
      setUser(null);
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  return (
    <AuthContext.Provider 
      value={{
        user,
        loading,
        signIn,
        signOut,
        refreshAccessToken,
        isAdmin: user?.role === 'admin'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};