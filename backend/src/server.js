const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const calculoRoutes = require('./routes/calculoRoutes');
const profissoesRoutes = require('./routes/profissoesRoutes');

const app = express();
const PORT = process.env.BACKEND_PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/calculos', calculoRoutes);
app.use('/profissoes', profissoesRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'Sucesso',
    message: 'Backend da Calculadora NAF rodando com Express no Docker!',
  });
});

// Responde com 404 quando nenhuma rota cadastrada atende à requisição.
app.use((req, res) => {
  res.status(404).json({ error: 'Recurso não encontrado.' });
});

// Centraliza erros inesperados e mantém o formato padrão das respostas de erro.
app.use((error, req, res, next) => {
  // Delega ao Express se a resposta já começou e não pode mais ser enviada.
  if (res.headersSent) {
    return next(error);
  }

  console.error('Erro não tratado na API:', error);
  return res.status(500).json({ error: 'Erro interno do servidor.' });
});

app.listen(PORT, () => {
  console.log(`Servidor Express rodando na porta ${PORT}`);
});
