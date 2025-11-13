# Configuração do Banco de Dados Azure

Este documento explica como configurar a conexão com o banco de dados Azure SQL para o aplicativo VivaMais.

## Informações de Conexão

- **Servidor**: srv-vivamais.database.windows.net
- **Banco de Dados**: VivaMais
- **Usuário**: adminvivamais
- **Senha**: Z8hiPgBbw3@gBPK
- **Porta**: 1433

## Arquitetura

Como React Native não pode conectar diretamente com SQL Server, a arquitetura utiliza:

1. **App React Native** → 2. **API Backend (Node.js/Express)** → 3. **Azure SQL Database**

## Configuração do Banco de Dados

1. Execute os scripts SQL em `azure_schema.sql` no Azure Data Studio ou SQL Server Management Studio
2. Isso criará todas as tabelas necessárias e dados de exemplo

## Próximos Passos - Criar API Backend

Você precisa criar uma API backend para conectar o app React Native com o Azure SQL. Recomendações:

### Opção 1: Azure Functions (Serverless)
- Crie Azure Functions para cada endpoint (GET/POST/PUT/DELETE)
- Use a biblioteca `mssql` para conectar com o SQL Server
- Configure CORS para permitir requisições do app

### Opção 2: Azure App Service (Node.js/Express)
- Crie um servidor Express.js
- Use a biblioteca `mssql` para conexão com o banco
- Hospede no Azure App Service

### Exemplo de Endpoint (Node.js):

```javascript
const sql = require('mssql');

const config = {
  server: 'srv-vivamais.database.windows.net',
  database: 'VivaMais',
  user: 'adminvivamais',
  password: 'Z8hiPgBbw3@gBPK',
  port: 1433,
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

// GET /api/questionnaires
app.get('/api/questionnaires', async (req, res) => {
  try {
    await sql.connect(config);
    const result = await sql.query`SELECT * FROM questionnaires WHERE is_active = 1`;
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
```

## Endpoints Necessários

A API deve implementar os seguintes endpoints:

### Questionários
- `GET /api/questionnaires` - Listar questionários
- `POST /api/questionnaires` - Criar questionário
- `PUT /api/questionnaires/:id` - Atualizar questionário
- `DELETE /api/questionnaires/:id` - Deletar questionário
- `GET /api/questionnaires/:id` - Buscar questionário específico

### Questões
- `GET /api/questionnaires/:id/questions` - Listar questões de um questionário
- `POST /api/questions` - Criar questão
- `PUT /api/questions/:id` - Atualizar questão
- `DELETE /api/questions/:id` - Deletar questão

### Respostas
- `POST /api/responses` - Salvar resposta
- `GET /api/questionnaires/:id/responses` - Listar respostas de um questionário
- `GET /api/users/:id/responses` - Listar respostas de um usuário

### Autenticação
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Registro
- `GET /api/health` - Health check

## Configuração no App

1. Atualize a URL da API em `src/database/config.js`:
   ```javascript
   API_URLS: {
     production: 'https://sua-api.azurewebsites.net/api',
     // ...
   }
   ```

2. Defina o ambiente em `src/database/config.js`:
   ```javascript
   CURRENT_ENV: 'production', // quando a API estiver pronta
   ```

## Segurança

⚠️ **IMPORTANTE**: 
- As credenciais estão hardcoded para desenvolvimento
- Em produção, use Azure Key Vault ou variáveis de ambiente
- Configure firewall do Azure SQL para permitir apenas IPs necessários
- Use HTTPS para todas as comunicações
- Implemente autenticação JWT na API

## Testando a Conexão

Após configurar a API, teste usando:
```javascript
import { testConnection } from './src/database/azureDatabase';

testConnection().then(success => {
  console.log('Conexão:', success ? 'OK' : 'Falhou');
});
```

## Bibliotecas Recomendadas para a API

```bash
npm install express mssql cors helmet bcryptjs jsonwebtoken
```

- `express`: Framework web
- `mssql`: Driver para SQL Server
- `cors`: Configuração de CORS
- `helmet`: Segurança adicional
- `bcryptjs`: Hash de senhas
- `jsonwebtoken`: Autenticação JWT