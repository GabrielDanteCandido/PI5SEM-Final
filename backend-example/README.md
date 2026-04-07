# VivaMais API Backend

API Express usada pelo painel web e pelo app, com Firestore via `firebase-admin`.

## Executar localmente

```bash
cd backend-example
npm install
cp .env.example .env
npm run dev
```

Em desenvolvimento local, voce pode usar `firebase-adminsdk-key.json` na raiz da pasta.

## Deploy recomendado

Use Cloud Run para a API e Firebase Hosting para o frontend.

```bash
cd PI5SEM-Final/backend-example
gcloud run deploy vivamais-api ^
  --source . ^
  --region southamerica-east1 ^
  --allow-unauthenticated
```

Variaveis obrigatorias em producao:

```env
NODE_ENV=production
JWT_SECRET=...
ADMIN_INITIAL_PASSWORD=...
ALLOWED_ORIGINS=https://projeto-vida-quest.web.app,https://projeto-vida-quest.firebaseapp.com
FIREBASE_PROJECT_ID=...
FIREBASE_PRIVATE_KEY_ID=...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=...
FIREBASE_CLIENT_ID=...
```

## Observacoes de producao

- Nao use `firebase-adminsdk-key.json` no Cloud Run.
- Nao deixe `JWT_SECRET` com valor padrao.
- Restrinja `ALLOWED_ORIGINS` aos dominios reais do frontend.
- Se IA estiver ativa, configure `GEMINI_API_KEY` e/ou `OPENAI_API_KEY`.
