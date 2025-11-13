const bcrypt = require('bcryptjs');

console.log('Testando novos hashes:');

// Novos hashes corretos
const newAdminHash = '$2a$10$NL/N7E4J27ttbGHwWlMPF.lWuvOe2tqlD3WX1usiv8UTrdJKyQy.q';
const newSupervisorHash = '$2a$10$3lcMBm.TfvCObWMl34vdaOiNUABTLpR7zdMre4D0TV68jyXJJwBJe';

console.log('admin123 com novo hash:', bcrypt.compareSync('admin123', newAdminHash));
console.log('supervisor123 com novo hash:', bcrypt.compareSync('supervisor123', newSupervisorHash));

if (bcrypt.compareSync('admin123', newAdminHash)) {
    console.log('✅ Hash do admin está correto!');
} else {
    console.log('❌ Hash do admin ainda está incorreto');
}

if (bcrypt.compareSync('supervisor123', newSupervisorHash)) {
    console.log('✅ Hash do supervisor está correto!');
} else {
    console.log('❌ Hash do supervisor ainda está incorreto');
}