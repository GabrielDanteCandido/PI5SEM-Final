// Teste dos endpoints de estatísticas
const http = require('http');

const testEndpoints = [
  '/api/questionnaires',
  '/api/questionnaires/1/statistics',
  '/api/questions/1/statistics'
];

async function testEndpoint(endpoint) {
  return new Promise((resolve) => {
    const options = {
      hostname: '10.0.3.28',
      port: 3000,
      path: endpoint,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({
          endpoint,
          status: res.statusCode,
          statusText: res.statusMessage,
          response: data
        });
      });
    });
    
    req.on('error', (error) => {
      resolve({
        endpoint,
        error: error.message
      });
    });
    
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Testando endpoints de estatísticas...\n');
  
  for (const endpoint of testEndpoints) {
    const result = await testEndpoint(endpoint);
    
    console.log(`📡 ${endpoint}`);
    if (result.error) {
      console.log(`❌ Erro: ${result.error}`);
    } else {
      console.log(`✅ Status: ${result.status} ${result.statusText}`);
      if (result.status === 200) {
        console.log(`📄 Response: ${result.response.substring(0, 100)}...`);
      } else {
        console.log(`📄 Error Response: ${result.response}`);
      }
    }
    console.log('');
  }
}

runTests();