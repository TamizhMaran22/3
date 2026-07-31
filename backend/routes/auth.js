// routes/auth.js
const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const pool = require('../config/db');

const router = express.Router();
const SALT_ROUNDS = 10;

function getClientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
}

// ---------------------------------------------------------------
// POST /api/auth/register
// ---------------------------------------------------------------
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, full_name } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'username, email and password are required' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1',
      [username, email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Username or email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    await pool.query(
      'INSERT INTO users (username, email, password_hash, full_name) VALUES (?, ?, ?, ?)',
      [username, email, passwordHash, full_name || null]
    );

    res.status(201).json({ message: 'Registration successful. You can now log in.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// ---------------------------------------------------------------
// POST /api/auth/login
// ---------------------------------------------------------------
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const ip = getClientIp(req);

  try {
    if (!username || !password) {
      return res.status(400).json({ error: 'username and password are required' });
    }

    // Brute-force guard: block after 5 failed attempts in 15 minutes
    const [recentFails] = await pool.query(
      `SELECT COUNT(*) AS failed_attempts FROM login_audit
       WHERE username_tried = ? AND success = 0
       AND attempted_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)`,
      [username]
    );
    if (recentFails[0].failed_attempts >= 5) {
      return res.status(429).json({ error: 'Too many failed attempts. Try again later.' });
    }

    const [rows] = await pool.query(
      'SELECT id, username, password_hash, is_active, full_name FROM users WHERE username = ? LIMIT 1',
      [username]
    );

    const user = rows[0];
    const passwordOk = user ? await bcrypt.compare(password, user.password_hash) : false;

    await pool.query(
      'INSERT INTO login_audit (username_tried, user_id, success, ip_address) VALUES (?, ?, ?, ?)',
      [username, user ? user.id : null, passwordOk ? 1 : 0, ip]
    );

    if (!user || !passwordOk || !user.is_active) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const sessionToken = crypto.randomBytes(32).toString('hex');
    await pool.query(
      `INSERT INTO login_sessions (user_id, session_token, ip_address, user_agent, expires_at)
       VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 1 DAY))`,
      [user.id, sessionToken, ip, req.headers['user-agent'] || null]
    );

    res.cookie('session_token', sessionToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({
      message: 'Login successful',
      user: { id: user.id, username: user.username, full_name: user.full_name }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// ---------------------------------------------------------------
// GET /api/auth/me  -- validate session, used by welcome/shop/orders pages on load
// ---------------------------------------------------------------
router.get('/me', async (req, res) => {
  try {
    const token = req.cookies?.session_token;
    if (!token) return res.status(401).json({ error: 'Not logged in' });

    const [rows] = await pool.query(
      `SELECT u.id, u.username, u.full_name FROM login_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.session_token = ? AND s.expires_at > NOW()`,
      [token]
    );

    if (rows.length === 0) return res.status(401).json({ error: 'Session expired' });
    res.json({ user: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------
// POST /api/auth/logout
// ---------------------------------------------------------------
router.post('/logout', async (req, res) => {
  try {
    const token = req.cookies?.session_token;
    if (token) {
      await pool.query('DELETE FROM login_sessions WHERE session_token = ?', [token]);
    }
    res.clearCookie('session_token');
    res.json({ message: 'Logged out' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during logout' });
  }
});

module.exports = router;
