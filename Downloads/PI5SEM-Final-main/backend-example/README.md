# VivaMais API Backend

API Backend para o aplicativo VivaMais - Sistema de Pesquisa de Satisfação para Idosos.

## Configuração

### 1. Instalar Dependências

```bash
cd backend-example
npm install
```

### 2. Configurar Variáveis de Ambiente

```bash
cp .env.example .env
# Edite o arquivo .env com suas configurações
```

### 3. Configurar Banco de Dados

Execute os scripts SQL em `../src/database/azure_schema.sql` no seu Azure SQL Database.

### 4. Executar o Servidor

**Desenvolvimento:**
```bash
npm run dev
```

**Produção:**
```bash
npm start
```

## Endpoints da API

### Autenticação
- `POST /api/auth/login` - Login de usuário
- `POST /api/auth/register` - Registro de usuário

### Questionários
- `GET /api/questionnaires` - Listar questionários
- `GET /api/questionnaires/:id` - Buscar questionário específico
- `POST /api/questionnaires` - Criar questionário (autenticado)

### Questões
- `GET /api/questionnaires/:id/questions` - Listar questões
- `POST /api/questions` - Criar questão (autenticado)

### Respostas
- `POST /api/responses` - Salvar resposta
- `GET /api/questionnaires/:id/responses` - Listar respostas (autenticado)

### Utilitários
- `GET /api/health` - Health check

## Deploy no Azure

### Azure App Service

1. Crie um Azure App Service
2. Configure as variáveis de ambiente
3. Faça deploy do código
4. Atualize a URL no app React Native

### Azure Functions (Alternativa)

Você pode converter cada endpoint em uma Azure Function para uma arquitetura serverless.

## Segurança

- ✅ CORS configurado
- ✅ Helmet para cabeçalhos de segurança
- ✅ JWT para autenticação
- ✅ Bcrypt para hash de senhas
- ✅ Validação de entrada

## Monitoramento

Configure Azure Application Insights para monitoramento em produção.

## Estrutura do Banco

Veja `../src/database/azure_schema.sql` para a estrutura completa das tabelas.