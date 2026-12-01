# Biofit — versão completa (Angular + Express + Prisma + PostgreSQL)

Sistema de gestão da academia: cadastro de alunos, planos e pagamentos, com vencimento automático e painel de indicadores (receita do mês, alunos em dia, inadimplentes, novos alunos e receita dos últimos 6 meses).

Funcionalidades da versão completa:

- Interface em **Angular + Angular Material**; API em **Node.js + Express**; **Prisma ORM + PostgreSQL**.
- Autenticação por **JWT + refresh token** (com rotação e revogação).
- Cadastro de **alunos, planos e pagamentos**, com **cálculo automático de vencimento**.
- **Painel de indicadores**: receita mensal, alunos em dia, inadimplentes, novos alunos e gráfico dos últimos 6 meses.

## Estrutura

```
backend/                 API REST (Node.js + Express + TypeScript)
  prisma/schema.prisma   modelo do banco (PostgreSQL)
  prisma/seed.ts         cria o administrador e os planos iniciais
  src/server.ts          configuração do Express, CORS e rotas
  src/modules/           auth, alunos, planos, pagamentos, dashboard
  src/middleware/auth.ts verificação do token JWT
  src/utils/datas.ts     vencimento (meses curtos) e fuso de Brasília
  test/                  testes das regras de data (node:test)
frontend/                Angular + Angular Material
  src/app/core/          autenticação, interceptor, guard, API, formatos
  src/app/features/      login, menu, painel, alunos, planos, pagamentos
Dockerfile               imagem única: compila o site e a API (a API serve o site)
railway.json             configuração de publicação na Railway
```

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Interface | Angular 21 (componentes standalone e signals), Angular Material, Reactive Forms, Chart.js |
| Comunicação | HttpClient com RxJS; interceptor que anexa o token e renova a sessão; guard de rotas |
| API | Node.js, Express 5, TypeScript, CORS, dotenv |
| Banco | PostgreSQL com Prisma ORM, migrations versionadas e seed |
| Segurança | JWT de curta duração + refresh token guardado como hash no banco, com rotação; senhas com bcrypt; bloqueio após 10 tentativas de login |
| Qualidade | Vitest e jsdom no frontend, node:test no backend, Prettier e EditorConfig |
| Publicação | Railway (PostgreSQL + um serviço com API e site, via Dockerfile) |

## 1. Rodar no seu computador

Pré-requisitos: **Node.js 22** e um **PostgreSQL**. Se tiver Docker, o banco sobe com:

```bash
docker run --name biofit-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=biofit -p 5432:5432 -d postgres:16
```

### API

```bash
cd backend
cp .env.example .env          # ajuste DATABASE_URL, JWT_SECRET, ADMIN_EMAIL e ADMIN_SENHA
npm install
npx prisma migrate dev               # cria as tabelas (migrations já incluídas)
npm run seed                  # cria o administrador e os planos Mensal, Trimestral e Anual
npm run dev                   # API em http://localhost:3000/api
```

### Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm start                     # abre em http://localhost:4200
```

Entre com o `ADMIN_EMAIL` e a `ADMIN_SENHA` do arquivo `.env`.

### Testes

```bash
cd backend && npm test        # regras de data: meses curtos, ano bissexto, fuso
cd frontend && npm test       # formatos: datas, CPF, moeda (Vitest + jsdom)
```

## 2. Rotas da API

Todas, menos login, refresh, logout e health, exigem `Authorization: Bearer <token>`.

| Rota | Função |
| --- | --- |
| `POST /api/auth/login` | Entra e recebe o token de acesso e o refresh token |
| `POST /api/auth/refresh` | Troca o refresh token por um novo par (rotação) |
| `POST /api/auth/logout` | Revoga o refresh token |
| `GET /api/auth/me` | Dados do usuário logado |
| `GET, POST /api/planos` · `PUT, DELETE /api/planos/:id` | Planos; exclusão bloqueada se houver alunos |
| `GET, POST /api/alunos` · `GET, PUT, DELETE /api/alunos/:id` | Alunos; vencimento calculado pela duração do plano |
| `GET, POST /api/pagamentos` | Pagamentos; registrar renova o vencimento na mesma transação |
| `GET /api/dashboard` | Indicadores do painel |
| `GET /api/health` | Verifica se a API e o banco estão no ar |

## 3. Regras de negócio

- **Vencimento em meses curtos:** 31/01 + 1 mês = 28/02 (29/02 em ano bissexto), e não 3 de março.
- **Renovação:** aluno em dia soma a partir do vencimento atual; aluno atrasado soma a partir de hoje.
- **Situação:** calculada pela data de vencimento (em dia, inadimplente ou inativo), sem campo guardado.
- **Receita:** sempre somada a partir dos pagamentos registrados.
- **Pagamento guarda o plano vigente**, para a receita por plano continuar certa se o aluno trocar de plano.
- **Administrador** criado só pelo seed: não existe cadastro público de administrador.

## 4. Publicar na Railway

O projeto já está pronto: a pasta `backend/prisma/migrations` vai junto, e o `Dockerfile` compila o Angular e a API numa única imagem. A API responde em `/api` e serve o site no mesmo endereço, então não é preciso configurar CORS nem URL da API.

1. Suba esta pasta para um repositório no GitHub (os arquivos `Dockerfile` e `railway.json` precisam ficar na raiz).
2. Na Railway: **New Project → Deploy from GitHub repo** e escolha o repositório.
3. No mesmo projeto: **+ Create → Database → PostgreSQL**.
4. No serviço do app, aba **Variables**, crie:

   | Variável | Valor |
   | --- | --- |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
   | `JWT_SECRET` | um texto longo e aleatório (ex.: saída de `openssl rand -hex 48`) |
   | `ADMIN_EMAIL` | e-mail do administrador |
   | `ADMIN_SENHA` | senha do administrador (8 ou mais caracteres) |

5. Em **Settings → Networking**, clique em **Generate Domain**.
6. Aguarde o deploy (o primeiro leva alguns minutos por causa do build do Angular). A cada início, o serviço aplica as migrations, cria o administrador e os planos iniciais (só o que faltar) e sobe a API. O health check usa `/api/health`.

Abra o domínio gerado e entre com `ADMIN_EMAIL` e `ADMIN_SENHA`.

Variáveis opcionais: `ACCESS_TOKEN_TTL` (padrão `15m`), `REFRESH_TOKEN_DIAS` (padrão `7`), `TZ_ACADEMIA` (padrão `America/Sao_Paulo`) e `CORS_ORIGIN` (só se outro site, em outro endereço, for chamar a API).

### Alterar o banco depois

Mudou o `schema.prisma`? Rode `npx prisma migrate dev --name descricao` no seu computador e suba a nova pasta de `prisma/migrations`. A Railway aplica sozinha no próximo deploy.
