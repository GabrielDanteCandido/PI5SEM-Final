// Arquivo de configuração de ambiente
// IMPORTANTE: Este arquivo contém informações sensíveis.
// Em produção, use variáveis de ambiente

export const FIREBASE_CONFIG = {
  // Configurações do projeto Firebase
  apiKey: "AIzaSyBGK7Q8wF2Qs-Nx-YxF3pV8nV2-TlDdXdM", // Você precisará obter esta chave do Firebase Console
  authDomain: "projeto-vida-quest.firebaseapp.com",
  projectId: "projeto-vida-quest",
  storageBucket: "projeto-vida-quest.appspot.com",
  messagingSenderId: "101062547664048664177",
  appId: "1:101062547664048664177:web:abcdef123456789" // Você precisará obter este ID do Firebase Console
};

export const ENV_CONFIG = {
  // URLs da API - NUNCA usar localhost no React Native!
  API_URLS: {
    production: 'https://vivamais-api.herokuapp.com/api',
    development: 'http://192.168.3.134:3000/api', // SEU IP REAL Wi-Fi
    android_emulator: 'http://10.0.2.2:3000/api', // Para Android Emulator
    ios_simulator: 'http://192.168.3.134:3000/api', // Para iOS Simulator - usando IP real
    local: 'http://192.168.3.134:3000/api',
    staging: 'https://vivamais-api-staging.herokuapp.com/api'
  },
  
  // Configuração atual do ambiente
  CURRENT_ENV: 'development', // 'development', 'staging', 'production'
  
  // Configurações de timeout
  TIMEOUTS: {
    api: 30000, // 30 segundos
    upload: 60000 // 60 segundos
  }
};

// Função para obter a URL da API baseada no ambiente atual
export const getApiUrl = () => {
  // Para desenvolvimento, detectar plataforma e usar IP correto
  if (ENV_CONFIG.CURRENT_ENV === 'development') {
    try {
      // Tentar importar Platform do React Native
      const { Platform } = require('react-native');
      
      if (Platform.OS === 'android') {
        // Android emulator usa 10.0.2.2 para acessar localhost do host
        console.log('📱 Detectado Android - usando 10.0.2.2');
        return ENV_CONFIG.API_URLS.android_emulator;
      } else if (Platform.OS === 'ios') {
        // iOS simulator NUNCA usar localhost, usar IP real da rede Wi-Fi
        console.log('📱 Detectado iOS - usando IP da rede Wi-Fi (172.20.10.4)');
        return ENV_CONFIG.API_URLS.ios_simulator; // 172.20.10.4
      }
    } catch (e) {
      console.log('⚠️ Não foi possível detectar plataforma, usando IP da rede');
    }
  }
  
  const url = ENV_CONFIG.API_URLS[ENV_CONFIG.CURRENT_ENV] || ENV_CONFIG.API_URLS.development;
  console.log(`🌐 URL da API: ${url}`);
  return url;
};

// Função para definir o ambiente
export const setEnvironment = (env) => {
  if (ENV_CONFIG.API_URLS[env]) {
    ENV_CONFIG.CURRENT_ENV = env;
  } else {
    console.warn(`Ambiente '${env}' não encontrado. Usando desenvolvimento.`);
  }
};

export default ENV_CONFIG;