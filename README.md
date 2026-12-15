# 🧮 Calculadora Tributária NAF - Comparativo PF vs PJ (2026)

Aplicação web full-stack desenvolvida para o **Núcleo de Apoio Contábil e Fiscal (NAF)**. O projeto automatiza simulações tributárias e compara a atuação como **Pessoa Física** (IRPF/Livro Caixa) e **Pessoa Jurídica** (Simples Nacional e Fator R), considerando as regras fiscais do ano-calendário **2026**.

Atualmente, a plataforma atende:

- Psicólogo
- Arquiteto
- Advogado
- Médico
- Dentista

> Os cálculos têm finalidade educacional e auxiliam na análise do cenário tributário. Eles não substituem orientação contábil ou tributária profissional.

## ✨ Funcionalidades

- Cadastro e autenticação de usuários com BCrypt e JWT.
- Cálculo de tributação para Pessoa Física com IRPF progressivo e despesas escrituradas no Livro Caixa.
- Cálculo de tributação para Pessoa Jurídica com os Anexos III, IV e V do Simples Nacional.
- Aplicação do Fator R para Médicos e Dentistas.
- Recolhimento de INSS sobre o pró-labore.
- Consideração de ISS municipal.
- Comparativo da melhor opção tributária e da economia mensal estimada.
- Histórico de simulações vinculado ao usuário autenticado.
- Consulta e exclusão de simulações salvas.
- Exportação de relatórios comparativos em PDF.
- Páginas de FAQ, Sobre e navegação protegida por autenticação.

## 🏗️ Arquitetura e Tecnologias

```text
React + Vite + Tailwind CSS
            ↓
Axios / REST API
            ↓
Node.js + Express
            ↓
Prisma ORM
            ↓
PostgreSQL
```

| Área | Tecnologias |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, React Router, React Hook Form, Axios |
| Backend | Node.js, Express |
| Banco de dados | PostgreSQL, Prisma ORM |
| Segurança | BCrypt, JSON Web Token (JWT) |
| Infraestrutura | Docker e Docker Compose |
| Relatórios | html2pdf.js |


## 📊 Regras fiscais implementadas

- **Pessoa Física:** cálculo progressivo do IRPF 2026 com dedução de custos operacionais registrados no Livro Caixa.
- **Pessoa Jurídica:** apuração do Simples Nacional conforme a atividade:
  - Advogados: Anexo IV.
  - Médicos e Dentistas: Anexo III ou V, conforme o Fator R.
  - Psicólogos e Arquitetos: alíquotas do Anexo III.
- **INSS:** cálculo sobre o pró-labore com base no salário mínimo vigente em 2026.
- **ISS:** suporte às alíquotas municipais cadastradas para cada profissão.
- **Parâmetros tributários:** faixas, alíquotas, presunções e valores fixos armazenados no PostgreSQL e separados por vigência.

## 🚀 Execução com Docker

### Pré-requisitos

- Docker Instalado
- Docker Desktop instalado e em execução (Opcional).
- Docker Compose disponível.

### Configuração

Na raiz do projeto, crie o arquivo de ambiente a partir do modelo:

```bash
cp .env.example .env
```

Configure as variáveis do arquivo `.env`:

- `NODE_ENV`: ambiente da aplicação (Valor padrão: development).
- `FRONTEND_PORT`: porta do frontend (Valor padrão: 5173).
- `BACKEND_PORT`: porta da API (Valor padrão: 3000).
- `DATABASE_PORT`: porta publicada do PostgreSQL (Valor padrão: 5432).
- `POSTGRES_USER`, `POSTGRES_PASSWORD` e `POSTGRES_DB`: credenciais e banco do PostgreSQL.
- `DATABASE_URL`: URL de conexão utilizada pelo Prisma.
- `JWT_SECRET`: chave secreta para assinatura dos tokens JWT.

Exemplo de URL de conexão dentro da rede Docker:

```text
postgresql://usuario:senha@database:5432/nome_do_banco?schema=public
```

Suba o ecossistema completo:

```bash
docker compose up --build
```

Os serviços ficam disponíveis em:

- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- Health check: http://localhost:3000/health
- Banco de Dados: PostgreSQL em `localhost:5432`, salvo alteração em `.env`

Após os containers iniciarem, execute o seed para cadastrar os dados iniciais no banco:

```bash
docker compose exec backend npx prisma db seed
```

Comandos úteis:

```bash
# Acompanhar os logs
docker compose logs -f

# Parar os containers
docker compose down

# Parar os containers e remover o volume do banco
docker compose down -v
```


## 🔌 Principais endpoints da API

| Grupo | Rotas principais | Autenticação |
|---|---|---|
| `/auth` | Cadastro e login (`POST /register`, `POST /login`); perfil (`GET /me`) | Apenas `/me` |
| `/profissoes` | Consulta das profissões | Sim |
| `/calculos` | Criar cálculo (`POST /`) e consultar histórico (`GET /historico`) | Sim |
| `/simulacoes` | Criar, listar, consultar e excluir simulações | Sim |
| `/tributos` | Consultar tributos cadastrados | Sim |
| `/tributosFixos` | Consultar tributos com valores fixos | Sim |
| `/tributosComFaixas` | Consultar tributos com faixas | Sim |
| `/tributosVariaveis` | Consultar tributos com alíquotas variáveis | Sim |
| `/aliquotasISS` | Consultar alíquotas municipais de ISS | Sim |

### Exemplos de requisição e resposta

Os exemplos usam a API local em `http://localhost:3000`. As rotas protegidas exigem o token JWT no cabeçalho `Authorization: Bearer <token>`. IDs, datas e valores numéricos abaixo são ilustrativos; os resultados dos cálculos dependem dos parâmetros tributários cadastrados no banco.

#### Cadastro e login

`POST /auth/register`

Resposta `201 Created`:

```json
{
  "message": "Usuário cadastrado com sucesso!",
  "user": {
    "id": "8b5a68d2-0231-46c6-9375-b0a2ce4a32b1",
    "name": "Ana Souza",
    "email": "ana@example.com",
    "createdAt": "2026-12-13T20:00:00.000Z"
  }
}
```

`POST /auth/login`

Resposta `200 OK`:

```json
{
  "message": "Login realizado com sucesso!",
  "token": "<JWT>",
  "user": {
    "id": "8b5a68d2-0231-46c6-9375-b0a2ce4a32b1",
    "name": "Ana Souza",
    "email": "ana@example.com"
  }
}
```

Use o valor de `token` nas próximas requisições protegidas. Por exemplo, para consultar o perfil:

`GET /auth/me`

Resposta `200 OK`:

```json
{
  "message": "Você está autenticado!",
  "user": {
    "id": "8b5a68d2-0231-46c6-9375-b0a2ce4a32b1",
    "name": "Ana Souza",
    "email": "ana@example.com"
  }
}
```

#### Consultar profissões

`GET /profissoes`

Resposta `200 OK`:

```json
[
  {
    "nome": "Médico",
    "usaFatorR": true
  },
  {
    "nome": "Advogado",
    "usaFatorR": false
  }
]
```

#### Criar uma simulação comparativa

`POST /simulacoes`

Para criar uma simulação, envie `profissao`, `rendaMensal` e `custosMensais`. Para profissões com Fator R, como Medicina e Odontologia, informe também `folha12` e `receita12` (valores acumulados dos últimos 12 meses). O campo `proLabore` é mensal e opcional.

Resposta `201 Created` (trecho ilustrativo; os objetos foram reduzidos para destacar os campos principais):

```json
{
  "simulacao": {
    "id": "4c258dda-cc74-4d15-ac1c-c9cdd5bf32f6",
    "faturamento": 10000,
    "custos": 1200,
    "folha12": 36000,
    "receita12": 120000,
    "proLabore": 3000,
    "impostoPF": 1511.27,
    "impostoPJ": 1030,
    "melhorOpcao": "PJ",
    "economiaMensal": 481.27
  },
  "comparativo": {
    "impostoPF": 1511.27,
    "impostoPJ": 1030,
    "melhorOpcao": "PJ",
    "economiaMensal": 481.27
  },
  "memoriaCalculo": {
    "anoReferencia": 2026
  }
}
```

#### Consultar e excluir simulações

Listar as simulações do usuário autenticado:

`GET /simulacoes`

Resposta `200 OK` (trecho ilustrativo):

```json
[
  {
    "id": "4c258dda-cc74-4d15-ac1c-c9cdd5bf32f6",
    "profissaoId": "c0fbbf1c-5972-40e8-9d95-5ec993c1b973",
    "faturamento": 10000,
    "custos": 1200,
    "impostoPF": 1511.27,
    "impostoPJ": 1030,
    "melhorOpcao": "PJ",
    "economiaMensal": 481.27,
    "profissao": {
      "id": "c0fbbf1c-5972-40e8-9d95-5ec993c1b973",
      "nome": "Médico",
      "usaFatorR": true
    }
  }
]
```

Para consultar uma simulação específica:

`GET /simulacoes/{id}`

Resposta `200 OK` (trecho ilustrativo):

```json
{
  "id": "4c258dda-cc74-4d15-ac1c-c9cdd5bf32f6",
  "faturamento": 10000,
  "custos": 1200,
  "impostoPF": 1511.27,
  "impostoPJ": 1030,
  "melhorOpcao": "PJ",
  "economiaMensal": 481.27,
  "profissao": {
    "nome": "Médico",
    "usaFatorR": true
  },
  "memoriaCalculo": {
    "anoReferencia": 2026
  }
}
```

Para excluí-la, use `DELETE /simulacoes/{id}`:

`DELETE /simulacoes/{id}`

A exclusão bem-sucedida retorna `204 No Content`, sem corpo JSON. As simulações só podem ser consultadas ou excluídas pelo usuário que as criou.

#### Consultar parâmetros tributários

As rotas de parâmetros retornam listas JSON e exigem autenticação. Por exemplo:

`GET /tributos`

Resposta `200 OK`:

```json
[
  {
    "codigo": "IRPF",
    "nome": "Imposto de Renda Pessoa Física (tabela mensal)",
    "esfera": "FEDERAL"
  }
]
```

Use o mesmo formato de requisição para `GET /tributosFixos`, `GET /tributosComFaixas`, `GET /tributosVariaveis` e `GET /aliquotasISS`. Cada rota retorna os valores cadastrados do respectivo tipo de parâmetro.

Erros de validação são retornados com status `400`, recursos inexistentes com `404` e falhas inesperadas com `500`. O formato padrão é:

```json
{
  "error": "mensagem descritiva"
}
```
