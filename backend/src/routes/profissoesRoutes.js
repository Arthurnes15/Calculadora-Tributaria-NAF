const express = require('express');
const router = express.Router();
const profissoesController = require('../controllers/profissoesController');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/', authMiddleware, profissoesController.read);

module.exports = router;
