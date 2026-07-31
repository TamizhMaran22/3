// js/auth.js
// Talks to the App tier API (Node/Express + MySQL RDS) through the
// internal ALB. In production the Web tier's nginx reverse-proxies
// "/api/*" straight to the internal ALB, so the browser can just call
// a relative path. If you're testing the frontend standalone against
// a locally running backend, change API_BASE to e.g. "http://localhost:4000".
const API_BASE = '/api';

function showMessage(el, text, type) {
  if (!el) return;
  el.textContent = text;
  el.className = `form-msg ${type}`;
}

// ---------------- Register page ----------------
const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('form-msg');
    const payload = {
      username: document.getElementById('username').value.trim(),
      email: document.getElementById('email').value.trim(),
      phone: document.getElementById('phone').value.trim(),
      password: document.getElementById('password').value,
      full_name: document.getElementById('full_name').value.trim()
    };

    if (payload.password.length < 8) {
      showMessage(msg, 'Password must be at least 8 characters.', 'error');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        showMessage(msg, data.error || 'Registration failed.', 'error');
        return;
      }
      showMessage(msg, 'Account created. Redirecting to login…', 'success');
      setTimeout(() => (window.location.href = 'login.html'), 1200);
    } catch (err) {
      showMessage(msg, 'Could not reach the server. Please try again.', 'error');
    }
  });
}

// ---------------- Login page ----------------
// On success, the user is redirected to welcome.html (not straight to the shop),
// per the required login -> welcome -> [shop/orders/...] flow.
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('form-msg');
    const payload = {
      username: document.getElementById('username').value.trim(),
      password: document.getElementById('password').value
    };

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        showMessage(msg, data.error || 'Login failed.', 'error');
        return;
      }
      window.location.href = 'welcome.html';
    } catch (err) {
      showMessage(msg, 'Could not reach the server. Please try again.', 'error');
    }
  });
}

// ---------------- Session check + logout, shared by every protected page ----------------
// (welcome.html, shop.html, orders.html all include this script)
async function requireSession() {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, { credentials: 'include' });
    if (!res.ok) {
      window.location.href = 'login.html';
      return null;
    }
    const data = await res.json();
    const nameEl = document.getElementById('welcome-name');
    if (nameEl) nameEl.textContent = data.user.full_name || data.user.username;
    return data.user;
  } catch (err) {
    window.location.href = 'login.html';
    return null;
  }
}

// welcome.html only needs the session check for the name + auth guard
if (document.getElementById('welcome-root')) {
  requireSession();
}

const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    await fetch(`${API_BASE}/auth/logout`, { method: 'POST', credentials: 'include' });
    window.location.href = 'login.html';
  });
}

