const express = require('express');
const router = express.Router();
const tributosComFaixasController = require('../controllers/tributosComFaixasController');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/', authMiddleware, tributosComFaixasController.read);

module.exports = router;
