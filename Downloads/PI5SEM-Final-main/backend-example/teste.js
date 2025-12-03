// Teste de conectividade com o endpoint de questionários
const https = require('https');
const http = require('http');

async function testQuestionnaireEndpoint() {
  try {
    console.log('🧪 Testando endpoint de questionários...');
    
    const options = {
      hostname: '10.0.3.28',
      port: 3000,
      path: '/api/questionnaires',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    const req = http.request(options, (res) => {
      console.log('📡 Status:', res.statusCode, res.statusMessage);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          if (res.statusCode === 200) {
            const jsonData = JSON.parse(data);
            console.log('✅ Dados recebidos:', jsonData);
            console.log('📊 Quantidade de questionários:', jsonData.length);
          } else {
            console.log('❌ Erro na resposta:', data);
          }
        } catch (parseError) {
          console.log('❌ Erro ao fazer parse da resposta:', parseError.message);
          console.log('📄 Resposta bruta:', data);
        }
      });
    });
    
    req.on('error', (error) => {
      console.error('❌ Erro na conexão:', error.message);
    });
    
    req.end();
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
  }
}

testQuestionnaireEndpoint();