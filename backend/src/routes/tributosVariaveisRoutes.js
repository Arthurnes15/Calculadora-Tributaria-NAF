const express = require('express');
const router = express.Router();
const tributosVariaveisController = require('../controllers/tributosVariaveisController');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/', authMiddleware, tributosVariaveisController.read);

module.exports = router;
