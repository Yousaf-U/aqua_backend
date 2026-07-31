const express = require('express');
const router = express.Router();
const db = require('./database');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-super-secret-key-change-this';

function isAdmin(req, res, next) {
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

router.get('/', isAdmin, async (req, res) => {
  try {
    const users = await db.query('SELECT COUNT(*) as count FROM users');
    const products = await db.query('SELECT COUNT(*) as count FROM products');
    const orders = await db.query('SELECT COUNT(*) as count FROM orders');
    const revenue = await db.query('SELECT SUM(total) as total FROM orders');

    res.json({
      users: users.rows[0].count,
      products: products.rows[0].count,
      orders: orders.rows[0].count,
      revenue: revenue.rows[0].total || 0
    });
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch stats' });
  }
});

module.exports = router;
