const os = require('os');
const fs = require('fs');
const path = require('path');

/**
 * Script para detectar automaticamente o IP da máquina na rede Wi-Fi
 * e atualizar o arquivo .env
 */

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  
  // Prioridade: Wi-Fi > Ethernet > Outros
  const priorities = ['Wi-Fi', 'Ethernet', 'eth0', 'en0', 'wlan0'];
  
  for (const priority of priorities) {
    if (interfaces[priority]) {
      for (const iface of interfaces[priority]) {
        // Pegar apenas IPv4 não-interno
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  }
  
  // Fallback: procurar qualquer interface IPv4 não-interna
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  
  return null;
}

function updateEnvFile(ip) {
  const envPath = path.join(__dirname, '..', '.env');
  
  let content = '';
  
  if (fs.existsSync(envPath)) {
    content = fs.readFileSync(envPath, 'utf8');
    
    // Atualizar API_HOST se existir
    if (content.includes('API_HOST=')) {
      content = content.replace(/API_HOST=.*/g, `API_HOST=${ip}`);
    } else {
      content += `\nAPI_HOST=${ip}\n`;
    }
  } else {
    content = `# Auto-gerado pelo script detect-ip.js
CURRENT_ENV=development
API_HOST=${ip}
API_PORT=3000
`;
  }
  
  fs.writeFileSync(envPath, content);
  console.log(`✅ Arquivo .env atualizado com IP: ${ip}`);
}

function updateConfigFile(ip) {
  const configPath = path.join(__dirname, '..', 'src', 'database', 'config.js');
  
  if (!fs.existsSync(configPath)) {
    console.warn('⚠️ Arquivo config.js não encontrado');
    return;
  }
  
  let content = fs.readFileSync(configPath, 'utf8');
  
  // Atualizar todos os IPs no arquivo config.js
  const oldIpPattern = /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/g;
  
  content = content.replace(
    /development: 'http:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000\/api'/g,
    `development: 'http://${ip}:3000/api'`
  );
  
  content = content.replace(
    /ios_simulator: 'http:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000\/api'/g,
    `ios_simulator: 'http://${ip}:3000/api'`
  );
  
  content = content.replace(
    /local: 'http:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000\/api'/g,
    `local: 'http://${ip}:3000/api'`
  );
  
  fs.writeFileSync(configPath, content);
  console.log(`✅ Arquivo config.js atualizado com IP: ${ip}`);
}

function updateUserDashboard(ip) {
  const dashboardPath = path.join(__dirname, '..', 'src', 'screens', 'UserDashboard.js');
  
  if (!fs.existsSync(dashboardPath)) {
    console.warn('⚠️ Arquivo UserDashboard.js não encontrado');
    return;
  }
  
  let content = fs.readFileSync(dashboardPath, 'utf8');
  
  // Atualizar o IP hardcoded no UserDashboard
  content = content.replace(
    /const apiUrl = 'http:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000\/api'/g,
    `const apiUrl = 'http://${ip}:3000/api'`
  );
  
  fs.writeFileSync(dashboardPath, content);
  console.log(`✅ Arquivo UserDashboard.js atualizado com IP: ${ip}`);
}

// Executar
console.log('🔍 Detectando IP da máquina na rede...\n');

const ip = getLocalIp();

if (ip) {
  console.log(`📡 IP detectado: ${ip}\n`);
  console.log('🔄 Atualizando arquivos de configuração...\n');
  
  updateEnvFile(ip);
  updateConfigFile(ip);
  updateUserDashboard(ip);
  
  console.log('\n✅ Configuração concluída!');
  console.log(`\n📱 Use este IP no seu app: http://${ip}:3000/api`);
  console.log('\n💡 Inicie o servidor com: npm run dev\n');
} else {
  console.error('❌ Não foi possível detectar o IP da máquina.');
  console.log('💡 Execute manualmente: ipconfig (Windows) ou ifconfig (Mac/Linux)');
  console.log('💡 E configure o IP no arquivo .env\n');
}
