const express = require('express');
const router = express.Router();
const calculoController = require('../controllers/calculoController');
const authMiddleware = require('../middlewares/authMiddleware');

// Exige autenticação antes de criar um cálculo.
router.post('/', authMiddleware, calculoController.create);

// Exige autenticação antes de consultar o histórico do usuário.
router.get('/historico', authMiddleware, calculoController.history);

module.exports = router;
