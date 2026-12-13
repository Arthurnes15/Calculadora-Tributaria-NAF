const express = require('express');
const router = express.Router();
const tributosFixosController = require('../controllers/tributosFixosController');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/', authMiddleware, tributosFixosController.read);

module.exports = router;
