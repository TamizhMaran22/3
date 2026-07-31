// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

// Import route modules
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const shopRoutes = require('./routes/shop');

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Health check route for ALB
app.get('/api/health', (req, res) => {
  res.status(200).send('OK');
});

// Application routes
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/api', shopRoutes);

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`App-tier API server listening on port ${PORT}`);
});

