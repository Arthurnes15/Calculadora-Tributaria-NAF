const express = require('express');
const router = express.Router();
const aliquotasISSController = require('../controllers/aliquotasISSController');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/', authMiddleware, aliquotasISSController.read);

module.exports = router;
