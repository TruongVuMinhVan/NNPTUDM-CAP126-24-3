const express = require('express');
const router = express.Router();
const importController = require('../controllers/importController');

// Route import người dùng từ file user.xlsx ở thư mục gốc
router.post('/users', importController.importUsers);

module.exports = router;
