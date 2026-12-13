const express = require('express');
const router = express.Router();
const tributosController = require('../controllers/tributosController');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/', authMiddleware, tributosController.read);

module.exports = router;
