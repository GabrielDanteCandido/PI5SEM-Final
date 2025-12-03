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

  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('@user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (username, password) => {
    try {
      const userData = await authenticateUser(username, password);
      console.log('🔑 Resposta completa da autenticação:', userData);
      
      if (userData && userData.success) {
        const user = userData.user;
        const token = userData.token;
        console.log('👤 Dados do usuário logado:', user);
        console.log('👑 Role do usuário:', user.role);
        console.log('🔍 É admin?', user.role === 'admin');
        console.log('🔑 Token recebido:', token ? 'SIM' : 'NÃO');
        
        // Salvar usuário com token
        const userWithToken = { ...user, token };
        await AsyncStorage.setItem('@user', JSON.stringify(userWithToken));
        
        // Salvar token separadamente também (para compatibilidade)
        await AsyncStorage.setItem('@token', token);
        await AsyncStorage.setItem('token', token);
        await AsyncStorage.setItem('userId', user.id);
        
        console.log('💾 Token salvo nos storages: @token, token');
        console.log('💾 UserId salvo:', user.id);
        
        setUser(userWithToken);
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
      await AsyncStorage.removeItem('@user');
      await AsyncStorage.removeItem('@token');
      await AsyncStorage.removeItem('token');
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
        isAdmin: user?.role === 'admin'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};