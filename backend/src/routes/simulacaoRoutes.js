const express = require('express');
const simulacaoController = require('../controllers/simulacaoController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware, simulacaoController.create);
router.get('/', authMiddleware, simulacaoController.list);
router.get('/:id', authMiddleware, simulacaoController.getById);
router.delete('/:id', authMiddleware, simulacaoController.remove);

module.exports = router;
