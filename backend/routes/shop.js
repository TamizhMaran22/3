// routes/shop.js
// Product catalogue + order placement / order history for the App tier.
const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// ---- Middleware: require a valid session cookie ----
async function requireAuth(req, res, next) {
  const token = req.cookies?.session_token;
  if (!token) return res.status(401).json({ error: 'Not logged in' });

  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.full_name FROM login_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.session_token = ? AND s.expires_at > NOW()`,
    [token]
  );
  if (rows.length === 0) return res.status(401).json({ error: 'Session expired' });

  req.user = rows[0];
  next();
}

// ---------------------------------------------------------------
// GET /api/products — public product catalogue for the shop page
// ---------------------------------------------------------------
router.get('/products', async (req, res) => {
  try {
    const [products] = await pool.query(
      `SELECT id, name, description, category, price, unit, image_url, stock_quantity
       FROM products
       WHERE is_active = 1
       ORDER BY category, name`
    );
    res.json({ products });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load products' });
  }
});

// ---------------------------------------------------------------
// POST /api/orders — place an order (requires login)
// body: { items: [{ product_id, quantity }], shipping_address, contact_phone, payment_method }
// ---------------------------------------------------------------
router.post('/orders', requireAuth, async (req, res) => {
  const { items, shipping_address, contact_phone, payment_method } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty' });
  }
  if (!shipping_address) {
    return res.status(400).json({ error: 'Shipping address is required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Look up current prices/stock for every product in the cart
    const productIds = items.map((i) => i.product_id);
    const [products] = await conn.query(
      `SELECT id, name, price, stock_quantity FROM products WHERE id IN (?)`,
      [productIds]
    );
    const productMap = Object.fromEntries(products.map((p) => [p.id, p]));

    let total = 0;
    const lineItems = [];
    for (const item of items) {
      const product = productMap[item.product_id];
      const qty = Number(item.quantity);
      if (!product || !qty || qty <= 0) {
        throw new Error('Invalid item in cart');
      }
      if (product.stock_quantity < qty) {
        throw new Error(`${product.name} is out of stock`);
      }
      const subtotal = Number(product.price) * qty;
      total += subtotal;
      lineItems.push({ product, qty, subtotal });
    }

    const [orderResult] = await conn.query(
      `INSERT INTO orders (user_id, order_status, total_amount, shipping_address, contact_phone, payment_method)
       VALUES (?, 'pending', ?, ?, ?, ?)`,
      [req.user.id, total.toFixed(2), shipping_address, contact_phone || null, payment_method || 'cod']
    );
    const orderId = orderResult.insertId;

    for (const { product, qty, subtotal } of lineItems) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, subtotal)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, product.id, product.name, product.price, qty, subtotal.toFixed(2)]
      );
      await conn.query(
        `UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?`,
        [qty, product.id, qty]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Order placed successfully', order_id: orderId, total_amount: total.toFixed(2) });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(400).json({ error: err.message || 'Could not place order' });
  } finally {
    conn.release();
  }
});

// ---------------------------------------------------------------
// GET /api/orders — order history for the logged-in user
// ---------------------------------------------------------------
router.get('/orders', requireAuth, async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT id, order_status, total_amount, shipping_address, payment_method, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    for (const order of orders) {
      const [items] = await pool.query(
        `SELECT product_name, unit_price, quantity, subtotal FROM order_items WHERE order_id = ?`,
        [order.id]
      );
      order.items = items;
    }

    res.json({ orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load order history' });
  }
});

// ---------------------------------------------------------------
// GET /api/orders/:id — single order detail (must belong to the user)
// ---------------------------------------------------------------
router.get('/orders/:id', requireAuth, async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT id, order_status, total_amount, shipping_address, contact_phone, payment_method, created_at
       FROM orders WHERE id = ? AND user_id = ? LIMIT 1`,
      [req.params.id, req.user.id]
    );
    if (orders.length === 0) return res.status(404).json({ error: 'Order not found' });

    const [items] = await pool.query(
      `SELECT product_name, unit_price, quantity, subtotal FROM order_items WHERE order_id = ?`,
      [req.params.id]
    );
    res.json({ order: { ...orders[0], items } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load order' });
  }
});

module.exports = router;
