const bcrypt = require('bcryptjs');

// Teste para verificar se o problema é com o JWT
console.log('🔍 Diagnóstico do problema de autenticação\n');

// 1. Verificar se conseguimos gerar tokens JWT
const jwt = require('jsonwebtoken');
const secret = process.env.JWT_SECRET || 'vivamais-secret-key'; // CORRIGIDO: Usar o mesmo secret do servidor

console.log('JWT Secret sendo usado:', secret);

const testUser = {
  id: 1,
  username: 'admin',
  role: 'admin',
  email: 'admin@vivamais.com'
};

console.log('1. Gerando token JWT de teste...');
const token = jwt.sign(testUser, secret, { expiresIn: '24h' });
console.log('Token gerado:', token.substring(0, 50) + '...');

console.log('\n2. Verificando token...');
try {
  const decoded = jwt.verify(token, secret);
  console.log('✅ Token válido. Dados decodificados:', decoded);
} catch (err) {
  console.log('❌ Token inválido:', err.message);
}

console.log('\n3. Testando hashes de senha...');
const adminHash = '$2a$10$NL/N7E4J27ttbGHwWlMPF.lWuvOe2tqlD3WX1usiv8UTrdJKyQy.q';
const isValidPassword = bcrypt.compareSync('admin123', adminHash);
console.log('Admin password valid:', isValidPassword);

console.log('\n4. Formato de token para Authorization header:');
console.log(`Authorization: Bearer ${token}`);

console.log('\n🎯 Para testar manualmente no React Native, use este token:');
console.log(token);