// Arquivo de teste para verificar a configuração do banco Azure
// Execute este arquivo para testar a conectividade

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { 
  testConnection, 
  getAllQuestionnaires,
  createQuestionnaire,
  setApiUrl 
} from '../database/firebaseDatabase';
import { 
  validateConfig, 
  checkApiHealth, 
  debugConfig,
  testEnvironments 
} from '../database/utils';
import { ENV_CONFIG } from '../database/config';

const DatabaseTestScreen = () => {
  const [testResults, setTestResults] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    debugConfig();
  }, []);

  const runTest = async (testName, testFunction) => {
    setLoading(true);
    try {
      console.log(`\n🧪 Executando teste: ${testName}`);
      const result = await testFunction();
      setTestResults(prev => ({
        ...prev,
        [testName]: { success: true, result, error: null }
      }));
      console.log(`✅ ${testName}: Sucesso`);
    } catch (error) {
      console.error(`❌ ${testName}: Erro -`, error);
      setTestResults(prev => ({
        ...prev,
        [testName]: { success: false, result: null, error: error.message }
      }));
    } finally {
      setLoading(false);
    }
  };

  const tests = [
    {
      name: 'Validar Configuração',
      function: () => validateConfig()
    },
    {
      name: 'Verificar API Health',
      function: () => checkApiHealth()
    },
    {
      name: 'Testar Conexão',
      function: () => testConnection()
    },
    {
      name: 'Listar Questionários',
      function: () => getAllQuestionnaires()
    },
    {
      name: 'Criar Questionário de Teste',
      function: () => createQuestionnaire(
        'Teste de Conectividade',
        'Questionário criado automaticamente para testar a conexão'
      )
    },
    {
      name: 'Testar Todos os Ambientes',
      function: () => testEnvironments()
    }
  ];

  const TestButton = ({ test }) => {
    const result = testResults[test.name];
    const getButtonColor = () => {
      if (!result) return '#007AFF';
      return result.success ? '#34C759' : '#FF3B30';
    };

    const getButtonText = () => {
      if (loading) return 'Testando...';
      if (!result) return `Testar ${test.name}`;
      return result.success ? `✅ ${test.name}` : `❌ ${test.name}`;
    };

    return (
      <TouchableOpacity
        style={{
          backgroundColor: getButtonColor(),
          padding: 15,
          margin: 5,
          borderRadius: 8,
          opacity: loading ? 0.6 : 1
        }}
        onPress={() => runTest(test.name, test.function)}
        disabled={loading}
      >
        <Text style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
          {getButtonText()}
        </Text>
        {result && result.error && (
          <Text style={{ color: 'white', fontSize: 12, marginTop: 5 }}>
            Erro: {result.error}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const showConfigInfo = () => {
    Alert.alert(
      'Configuração Atual',
      `Ambiente: ${ENV_CONFIG.CURRENT_ENV}\n` +
      `API URL: ${ENV_CONFIG.API_URLS[ENV_CONFIG.CURRENT_ENV]}\n` +
      `Servidor: ${ENV_CONFIG.AZURE_SQL.server}\n` +
      `Banco: ${ENV_CONFIG.AZURE_SQL.database}\n` +
      `Usuário: ${ENV_CONFIG.AZURE_SQL.user}`
    );
  };

  const clearResults = () => {
    setTestResults({});
  };

  return (
    <ScrollView style={{ flex: 1, padding: 20, backgroundColor: '#f5f5f5' }}>
      <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' }}>
        🧪 Teste de Conectividade Azure
      </Text>

      <View style={{ marginBottom: 20 }}>
        <TouchableOpacity
          style={{
            backgroundColor: '#8E8E93',
            padding: 15,
            borderRadius: 8,
            marginBottom: 10
          }}
          onPress={showConfigInfo}
        >
          <Text style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
            📋 Ver Configuração
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{
            backgroundColor: '#FF9500',
            padding: 15,
            borderRadius: 8
          }}
          onPress={clearResults}
        >
          <Text style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
            🗑️ Limpar Resultados
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 15 }}>
        Testes Disponíveis:
      </Text>

      {tests.map((test, index) => (
        <TestButton key={index} test={test} />
      ))}

      {Object.keys(testResults).length > 0 && (
        <View style={{ marginTop: 30 }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 15 }}>
            📊 Resultados dos Testes:
          </Text>
          {Object.entries(testResults).map(([testName, result]) => (
            <View key={testName} style={{
              backgroundColor: 'white',
              padding: 15,
              marginBottom: 10,
              borderRadius: 8,
              borderLeftWidth: 4,
              borderLeftColor: result.success ? '#34C759' : '#FF3B30'
            }}>
              <Text style={{ fontWeight: 'bold', fontSize: 16 }}>
                {result.success ? '✅' : '❌'} {testName}
              </Text>
              {result.error && (
                <Text style={{ color: '#FF3B30', marginTop: 5 }}>
                  {result.error}
                </Text>
              )}
              {result.result && typeof result.result === 'object' && (
                <Text style={{ color: '#8E8E93', marginTop: 5, fontSize: 12 }}>
                  {JSON.stringify(result.result, null, 2)}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      <View style={{ height: 50 }} />
    </ScrollView>
  );
};

export default DatabaseTestScreen;