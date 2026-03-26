// Configuração do banco de dados Firebase
// Este arquivo substitui azureDatabase.js para usar Firestore

import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';
import { initializeAuth, getReactNativePersistence, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FIREBASE_CONFIG, getApiUrl } from './config';

// Configuração do Firebase
const firebaseApp = initializeApp(FIREBASE_CONFIG);
export const db = getFirestore(firebaseApp);

// Configurar Auth com AsyncStorage persistence
export const auth = initializeAuth(firebaseApp, {
  persistence: getReactNativePersistence(AsyncStorage)
});

// URL da API backend - obtida dinamicamente da configuração
let API_BASE_URL = getApiUrl();

// Função auxiliar para fazer requisições HTTP (mantida para compatibilidade)
const apiRequest = async (endpoint, method = 'GET', data = null) => {
  try {
    const config = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      timeout: 10000, // 10 segundos de timeout
    };

    // Adicionar token de autenticação se disponível
    try {
      const storedUser = await AsyncStorage.getItem('@user');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        if (userData.token) {
          config.headers['Authorization'] = `Bearer ${userData.token}`;
        }
      }
    } catch (authError) {
      console.log('Nenhum token de autenticação encontrado:', authError);
    }

    if (data) {
      config.body = JSON.stringify(data);
    }

    const url = `${API_BASE_URL}${endpoint}`;
    console.log(`🌐 ${method} ${url}`);
    console.log(`🔧 API_BASE_URL: ${API_BASE_URL}`);
    console.log(`🔧 Config:`, JSON.stringify(config, null, 2));
    
    const response = await fetch(url, config);
    
    console.log(`📡 Response status: ${response.status} ${response.statusText}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.log(`❌ Error response body: ${errorText}`);
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const result = await response.json();
    console.log(`✅ Response received: ${JSON.stringify(result).substring(0, 100)}...`);
    return result;
  } catch (error) {
    console.error('Erro na requisição da API:', error);
    throw error;
  }
};

// Funções para gerenciar questionários
export const createQuestionnaire = async (title, description) => {
  try {
    const result = await apiRequest('/questionnaires', 'POST', {
      title,
      description,
      created_at: new Date().toISOString()
    });
    return result.id;
  } catch (error) {
    console.error('Erro ao criar questionário:', error);
    throw error;
  }
};

export const getAllQuestionnaires = async () => {
  try {
    console.log('🔍 Buscando questionários...');
    const result = await apiRequest('/questionnaires');
    console.log('✅ Questionários recebidos:', result.length);
    return result || []; // Garantir que sempre retorna um array
  } catch (error) {
    console.error('❌ Erro ao buscar questionários:', error);
    
    // Verificar se é um erro de rede ou autenticação
    if (error.message.includes('401')) {
      // Retornar array vazio em vez de lançar erro (pode ser logout em progresso)
      console.log('⚠️ Erro 401 - possível logout em progresso, retornando array vazio');
      return [];
    } else if (error.message.includes('403')) {
      throw new Error('Acesso negado. Verifique suas permissões.');
    } else if (error.message.includes('500')) {
      throw new Error('Erro interno do servidor. Tente novamente em alguns instantes.');
    } else if (error.message.includes('Network request failed') || error.message.includes('fetch')) {
      throw new Error('Erro de conexão. Verifique sua internet e se o servidor está funcionando.');
    } else {
      throw new Error(`Erro inesperado: ${error.message}`);
    }
  }
};

export const getActiveQuestionnaires = async (userId = null) => {
  try {
    console.log('🔍 Buscando questionários ativos...');
    console.log('👤 UserId passado para filtro:', userId);
    
    let url = '/questionnaires/active';
    if (userId) {
      url += `?userId=${userId}`;
    }
    
    console.log('📡 URL da requisição:', url);
    const result = await apiRequest(url);
    console.log('✅ Questionários ativos recebidos:', result.length);
    return result || []; // Garantir que sempre retorna um array
  } catch (error) {
    console.error('❌ Erro ao buscar questionários ativos:', error);
    // Se não há endpoint específico para ativos, usar todos os questionários
    return await getAllQuestionnaires();
  }
};

export const getQuestionnaireById = async (id) => {
  try {
    return await apiRequest(`/questionnaires/${id}`);
  } catch (error) {
    console.error('Erro ao buscar questionário:', error);
    throw error;
  }
};

export const updateQuestionnaire = async (id, title, description) => {
  try {
    return await apiRequest(`/questionnaires/${id}`, 'PUT', {
      title,
      description,
      updated_at: new Date().toISOString()
    });
  } catch (error) {
    console.error('Erro ao atualizar questionário:', error);
    throw error;
  }
};

export const deleteQuestionnaire = async (id) => {
  try {
    return await apiRequest(`/questionnaires/${id}`, 'DELETE');
  } catch (error) {
    console.error('Erro ao deletar questionário:', error);
    throw error;
  }
};

// Funções para gerenciar questões (estrutura embedded)
export const createQuestion = async (questionnaireId, text, type, options = null, order = null, is_required = true) => {
  try {
    console.log(`🔥 Criando questão embedded para questionário: ${questionnaireId}`);
    
    const result = await apiRequest(`/questionnaires/${questionnaireId}/questions`, 'POST', {
      text,
      type,
      options: options || null,
      order: order,
      is_required
    });
    
    console.log(`✅ Questão embedded criada: ${result.id}`);
    return result.id;
  } catch (error) {
    console.error('Erro ao criar questão embedded:', error);
    throw error;
  }
};

export const getQuestionsByQuestionnaire = async (questionnaireId) => {
  try {
    console.log(`� Buscando questões embedded para questionário: ${questionnaireId}`);
    
    const result = await apiRequest(`/questionnaires/${questionnaireId}/questions`);
    console.log(`✅ ${result.length} questões embedded encontradas`);
    
    return result;
  } catch (error) {
    console.error('Erro ao buscar questões:', error);
    return [];
  }
};

export const updateQuestion = async (questionnaireId, questionId, text, type, options = null, order = null, is_required = null) => {
  try {
    console.log(`🔥 Atualizando questão embedded: ${questionId} do questionário: ${questionnaireId}`);
    
    const updateData = {};
    if (text !== null) updateData.text = text;
    if (type !== null) updateData.type = type;
    if (options !== null) updateData.options = options;
    if (order !== null) updateData.order = order;
    if (is_required !== null) updateData.is_required = is_required;
    
    const result = await apiRequest(`/questionnaires/${questionnaireId}/questions/${questionId}`, 'PUT', updateData);
    
    console.log(`✅ Questão embedded atualizada: ${questionId}`);
    return result;
  } catch (error) {
    console.error('Erro ao atualizar questão embedded:', error);
    throw error;
  }
};

export const deleteQuestion = async (questionnaireId, questionId) => {
  try {
    console.log(`🔥 Deletando questão embedded: ${questionId} do questionário: ${questionnaireId}`);
    
    const result = await apiRequest(`/questionnaires/${questionnaireId}/questions/${questionId}`, 'DELETE');
    
    console.log(`✅ Questão embedded deletada: ${questionId}`);
    return result;
  } catch (error) {
    console.error('Erro ao deletar questão embedded:', error);
    throw error;
  }
};

// FUNÇÃO REMOVIDA: validateQuestionnaireHasQuestions
// Não é mais necessária - as questões estão embedded no questionário
// Para verificar se tem questões: questionnaire.questions && questionnaire.questions.length > 0

// Função para obter estatísticas de respostas
export const getResponseStatistics = async (questionnaireId) => {
  try {
    console.log(`📊 Buscando estatísticas para questionário: ${questionnaireId}`);
    const result = await apiRequest(`/questionnaires/${questionnaireId}/statistics`);
    return result;
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    return { totalResponses: 0, completionRate: 0 };
  }
};

// Função para verificar se usuário já respondeu um questionário
export const hasUserAnsweredQuestionnaire = async (userId, questionnaireId) => {
  try {
    console.log(`🔍 VERIFICAÇÃO DIRETA - Usuário ${userId} x Questionário ${questionnaireId}`);
    
    // Endpoint específico e direto
    const url = `/users/${userId}/questionnaires/${questionnaireId}/answered`;
    console.log(`📡 URL: ${url}`);
    
    const result = await apiRequest(url);
    
    console.log(`✅ RESPOSTA: ${result.answered ? 'JÁ RESPONDEU' : 'DISPONÍVEL'}`);
    return result.answered;
  } catch (error) {
    console.error('❌ ERRO:', error);
    return false;
  }
};

// Funções para gerenciar respostas
export const createResponse = async (questionnaireId, respondentName, respondentAge = null, userId = null) => {
  try {
    console.log(`💬 Criando resposta para questionário: ${questionnaireId}`);
    
    const result = await apiRequest('/responses/session', 'POST', {
      questionnaire_id: questionnaireId,
      respondent_name: respondentName,
      respondent_age: respondentAge,
      user_id: userId,
      created_at: new Date().toISOString()
    });
    
    console.log(`✅ Sessão de resposta criada: ${result.session_id}`);
    return result.session_id;
  } catch (error) {
    console.error('Erro ao criar resposta:', error);
    throw error;
  }
};

export const saveAnswer = async (sessionId, questionId, answerText, answerValue = null) => {
  try {
    console.log(`💾 Salvando resposta da questão: ${questionId}`);
    
    const result = await apiRequest('/responses', 'POST', {
      question_id: questionId,
      session_id: sessionId,
      value: answerText,
      numeric_value: answerValue,
      created_at: new Date().toISOString()
    });
    
    console.log(`✅ Resposta salva: ${result.id}`);
    return result.id;
  } catch (error) {
    console.error('Erro ao salvar resposta:', error);
    throw error;
  }
};

// Salvar múltiplas respostas de uma vez (otimizado)
export const saveAnswersBatch = async (sessionId, answersArray) => {
  try {
    console.log(`💾 Salvando ${answersArray.length} respostas em batch...`);
    
    const result = await apiRequest('/responses/batch', 'POST', {
      session_id: sessionId,
      responses: answersArray.map(a => ({
        question_id: a.questionId,
        value: a.answerText,
        numeric_value: a.answerValue
      }))
    });
    
    console.log(`✅ ${result.count} respostas salvas em batch!`);
    return result;
  } catch (error) {
    console.error('Erro ao salvar respostas em batch:', error);
    throw error;
  }
};

export const saveResponse = async (questionId, userId, value) => {
  try {
    const result = await apiRequest('/responses', 'POST', {
      question_id: questionId,
      user_id: userId,
      value,
      created_at: new Date().toISOString()
    });
    return result.id;
  } catch (error) {
    console.error('Erro ao salvar resposta:', error);
    throw error;
  }
};

export const getResponsesByQuestionnaire = async (questionnaireId) => {
  try {
    return await apiRequest(`/questionnaires/${questionnaireId}/responses`);
  } catch (error) {
    console.error('Erro ao buscar respostas:', error);
    return [];
  }
};

export const getResponsesByUser = async (userId) => {
  try {
    return await apiRequest(`/users/${userId}/responses`);
  } catch (error) {
    console.error('Erro ao buscar respostas do usuário:', error);
    return [];
  }
};

// Funções de autenticação
export const authenticateUser = async (username, password) => {
  try {
    return await apiRequest('/auth/login', 'POST', { username, password });
  } catch (error) {
    console.error('Erro na autenticação:', error);
    throw error;
  }
};

export const registerUser = async (username, fullName, email, password, role = 'user') => {
  try {
    return await apiRequest('/auth/register', 'POST', { 
      username, 
      full_name: fullName, 
      email, 
      password, 
      role 
    });
  } catch (error) {
    console.error('Erro no registro:', error);
    throw error;
  }
};

// Função para testar conectividade com múltiplas URLs
export const testDatabaseConnection = async () => {
  const urlsToTest = [
    'http://100.74.43.85:3000/api', // IP NordVPN redirecionado (PRINCIPAL)
    'http://10.0.2.2:3000/api',      // Android emulator
    'http://127.0.0.1:3000/api',     // iOS simulator alternativo
    'http://10.0.3.28:3000/api',     // IP antigo (backup)
  ];

  console.log('🧪 Testando conectividade em múltiplas URLs...');
  
  for (const testUrl of urlsToTest) {
    try {
      console.log(`🔍 Testando: ${testUrl}`);
      
      const response = await fetch(`${testUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        timeout: 5000,
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Sucesso com: ${testUrl}`);
        console.log(`📊 Resultado:`, result);
        
        // Atualizar a URL base se o teste passou
        API_BASE_URL = testUrl;
        return result;
      }
    } catch (error) {
      console.log(`❌ Falhou: ${testUrl} - ${error.message}`);
    }
  }
  
  throw new Error('Nenhuma URL de API respondeu. Verifique se o servidor está rodando.');
};

// Função para obter estatísticas
export const getDashboardStats = async () => {
  try {
    return await apiRequest('/statistics');
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    throw error;
  }
};

// Função para obter usuário atual
export const getCurrentUser = async () => {
  try {
    const storedUser = await AsyncStorage.getItem('@user');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      console.log('👤 Usuário atual obtido:', userData);
      return userData;
    }
    console.log('❌ Nenhum usuário logado encontrado');
    return null;
  } catch (error) {
    console.error('Erro ao obter usuário atual:', error);
    return null;
  }
};

// Função para obter estatísticas de uma questão específica
export const getQuestionStatistics = async (questionId) => {
  try {
    console.log(`📊 Buscando estatísticas para questão: ${questionId}`);
    return await apiRequest(`/questions/${questionId}/statistics`, 'GET');
  } catch (error) {
    console.error('Erro ao obter estatísticas da questão:', error);
    throw error;
  }
};

export default {
  createQuestionnaire,
  getAllQuestionnaires,
  getActiveQuestionnaires,
  getQuestionnaireById,
  updateQuestionnaire,
  deleteQuestionnaire,
  createQuestion,
  getQuestionsByQuestionnaire,
  updateQuestion,
  deleteQuestion,
  getResponseStatistics,
  hasUserAnsweredQuestionnaire,
  createResponse,
  saveAnswer,
  saveResponse,
  getResponsesByQuestionnaire,
  getResponsesByUser,
  authenticateUser,
  registerUser,
  testDatabaseConnection,
  getDashboardStats,
  getCurrentUser,
  getQuestionStatistics
};