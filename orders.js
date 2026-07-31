const express = require('express');
const router = express.Router();
const db = require('./database');
const jwt = require('jsonwebtoken');
const { sendReceipt } = require('./email');

const JWT_SECRET = 'your-super-secret-key-change-this';

function isAuthenticated(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ===== CREATE ORDERS TABLE =====
db.query(`
  CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    items TEXT NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).catch(() => {});

// ===== SAVE ORDER =====
router.post('/', isAuthenticated, async (req, res) => {
  const { items, total } = req.body;
  const userId = req.user.id;

  try {
    const result = await db.query(
      'INSERT INTO orders (user_id, items, total) VALUES ($1, $2, $3) RETURNING id',
      [userId, JSON.stringify(items), total]
    );

    // ===== SEND RECEIPT EMAIL =====
    try {
      await sendReceipt(
        req.user.email,
        req.user.username,
        items,
        total
      );
    } catch (emailErr) {
      console.log('Email error:', emailErr);
    }

    res.json({ message: 'Order saved!', orderId: result.rows[0].id });
  } catch (err) {
    console.error('Order save error:', err);
    res.status(500).json({ error: 'Could not save order' });
  }
});

// ===== GET USER ORDERS =====
router.get('/', isAuthenticated, async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await db.query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    res.json({ orders: result.rows });
  } catch (err) {
    console.error('Orders fetch error:', err);
    res.status(500).json({ error: 'Could not fetch orders' });
  }
});

module.exports = router;
