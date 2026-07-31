// routes/api.js
const express = require('express');

const router = express.Router();

// Health check used by the internal ALB target group
router.get('/health', (req, res) => res.json({ status: 'ok' }));

module.exports = router;

