# 💻 Calculadora Tributária NAF - Backend API

Esta pasta contém o servidor backend (API REST) da Calculadora Tributária, responsável pelas regras de negócio fiscais, autenticação de usuários e persistência de dados.

## 🛠️ Tecnologias e Dependências
* **Runtime & Framework:** Node.js com Express.
* **ORM & Banco de Dados:** Prisma ORM integrado ao PostgreSQL via Docker.
* **Segurança:** BCrypt (criptografia de senhas) e JSON Web Token (JWT para autenticação de sessões).
* **Desenvolvimento:** Nodemon com suporte a *Legacy Watch* para sincronização instantânea em containers.

## 🔑 Funcionalidades e Regras de Negócio Implementadas
* **Autenticação:** Cadastro de usuários com hash seguro e geração de tokens JWT no login.
* **Motor Fiscal (2026):**
  * **Pessoa Física:** Cálculo progressivo do IRPF 2026 deduzindo despesas operacionais escrituradas via Livro Caixa.
  * **Pessoa Jurídica:** Apuração do Simples Nacional considerando Anexo IV (Advocacia), Anexo III/Anexo V com Fator R ativo (Medicina e Odontologia) e alíquota fixa do Anexo III para Psicologia e Arquitetura, somado ao recolhimento obrigatório do INSS sobre pró-labore baseado no salário mínimo vigente de 2026 ($R\$\,1.621,00$).
* **Histórico:** Salvamento automático e consulta de simulações tributárias atreladas de forma relacional ao ID do usuário autenticado.
* **Validação e erros da API:** O endpoint de cálculo rejeita com status 400 renda mensal fora do intervalo (maior que R$ 0,00 e até R$ 15.000,00), custos negativos ou não numéricos, profissão não suportada e falta dos dados de folha/receita para o Fator R (Medicina e Odontologia). Recursos inexistentes retornam 404 e erros inesperados são tratados centralmente com status 500. As respostas de erro usam o formato `{ "error": "mensagem descritiva" }`.

## 🚀 Execução Local (Desenvolvimento Isolado)
Se houver a necessidade de rodar o servidor Express isoladamente fora do Docker local:

### Passo a Passo
1. Certifique-se de estar na pasta correta:
```bash
cd backend
```
2. Instale as dependências locais:
  ```bash
  npm install
  ```
3. Configure as variáveis de ambiente criando um arquivo `.env` a partir do modelo disponível:
  ```bash
  cp .env.example .env
  ```
  Defina no arquivo `.env` a string de conexão para o banco PostgreSQL local (`DATABASE_URL`) e uma chave secreta para os tokens JWT (`JWT_SECRET`).
  ```bash
  DATABASE_URL="postgresql://usuario:senha@localhost:5432/nome_banco?schema=public"
  ```
4. Gere o Prisma Client e execute as migrações do banco:
  ```bash
  npx prisma generate
  npx prisma migrate dev
  ```
5. Execute o seed para cadastrar os dados iniciais no banco:
  ```bash
  npx prisma db seed
  ```
6. Inicie o servidor em modo de desenvolvimento:
  ```bash
  npm start
  ```
