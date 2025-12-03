// Utilitários para desenvolvimento e teste do banco Azure
import { testDatabaseConnection, testDatabaseConnection as setApiUrl } from './firebaseDatabase';
import { ENV_CONFIG, setEnvironment } from './config';

// Função para testar diferentes ambientes
export const testEnvironments = async () => {
  const environments = ['development', 'staging', 'production'];
  const results = {};

  for (const env of environments) {
    console.log(`\n🔍 Testando ambiente: ${env}`);
    setEnvironment(env);
    
    try {
      const success = await testConnection();
      results[env] = success;
      console.log(`✅ ${env}: ${success ? 'Conectado' : 'Falhou'}`);
    } catch (error) {
      results[env] = false;
      console.log(`❌ ${env}: Erro - ${error.message}`);
    }
  }

  return results;
};

// Função para gerar dados de teste
export const generateTestData = () => {
  return {
    questionnaire: {
      title: 'Teste de Conectividade - VivaMais',
      description: 'Questionário criado para testar a conexão com Azure SQL Database'
    },
    questions: [
      {
        text: 'Esta é uma pergunta de teste. Como você classifica a conectividade?',
        type: 'rating'
      },
      {
        text: 'Qual sua idade?',
        type: 'number'
      },
      {
        text: 'Você está satisfeito com o sistema?',
        type: 'multiple_choice',
        options: ['Muito satisfeito', 'Satisfeito', 'Neutro', 'Insatisfeito', 'Muito insatisfeito']
      }
    ],
    users: [
      {
        username: 'teste_usuario',
        password: 'senha123',
        email: 'teste@vivamais.com',
        role: 'user'
      },
      {
        username: 'teste_admin',
        password: 'admin123',
        email: 'admin@vivamais.com',
        role: 'admin'
      }
    ]
  };
};

// Função para validar configuração
export const validateConfig = () => {
  const config = ENV_CONFIG.AZURE_SQL;
  const required = ['server', 'database', 'user', 'password'];
  
  const missing = required.filter(field => !config[field]);
  
  if (missing.length > 0) {
    console.error('❌ Configuração incompleta. Campos faltando:', missing);
    return false;
  }
  
  console.log('✅ Configuração válida');
  console.log(`📊 Servidor: ${config.server}`);
  console.log(`📊 Banco: ${config.database}`);
  console.log(`📊 Usuário: ${config.user}`);
  
  return true;
};

// Função para verificar se a API está respondendo
export const checkApiHealth = async (url = null) => {
  const apiUrl = url || ENV_CONFIG.API_URLS[ENV_CONFIG.CURRENT_ENV];
  
  try {
    console.log(`🔍 Verificando API: ${apiUrl}`);
    
    const response = await fetch(`${apiUrl}/health`, {
      method: 'GET',
      timeout: 10000
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API está respondendo:', data);
      return true;
    } else {
      console.log('❌ API retornou erro:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro ao conectar com API:', error.message);
    return false;
  }
};

// Função para debug de configuração
export const debugConfig = () => {
  console.log('\n📋 DEBUG - Configuração Atual:');
  console.log('================================');
  console.log('Ambiente atual:', ENV_CONFIG.CURRENT_ENV);
  console.log('URL da API:', ENV_CONFIG.API_URLS[ENV_CONFIG.CURRENT_ENV]);
  console.log('Servidor Azure:', ENV_CONFIG.AZURE_SQL.server);
  console.log('Banco de dados:', ENV_CONFIG.AZURE_SQL.database);
  console.log('Timeout API:', ENV_CONFIG.TIMEOUTS.api, 'ms');
  console.log('================================\n');
};

// Função para simular dados offline (para desenvolvimento)
export const getMockData = () => {
  return {
    questionnaires: [
      {
        id: 1,
        title: 'Pesquisa de Satisfação - Serviços para Idosos',
        description: 'Avalie a qualidade dos serviços oferecidos para a terceira idade',
        created_at: new Date().toISOString()
      }
    ],
    questions: [
      {
        id: 1,
        questionnaire_id: 1,
        text: 'Como você avalia o atendimento que recebeu?',
        type: 'rating'
      },
      {
        id: 2,
        questionnaire_id: 1,
        text: 'Qual sua idade?',
        type: 'number'
      }
    ],
    responses: []
  };
};

// Função para log detalhado de erro
export const logError = (context, error) => {
  console.group(`❌ Erro em ${context}`);
  console.error('Mensagem:', error.message);
  console.error('Stack:', error.stack);
  console.error('Timestamp:', new Date().toISOString());
  console.groupEnd();
};

export default {
  testEnvironments,
  generateTestData,
  validateConfig,
  checkApiHealth,
  debugConfig,
  getMockData,
  logError
};