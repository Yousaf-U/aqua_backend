const express = require('express');
const router = express.Router();
const db = require('./database');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-super-secret-key-change-this';

// ===== MIDDLEWARE: Check if user is admin =====
async function isAdmin(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// ===== GET ALL PRODUCTS (Public) =====
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM products ORDER BY id DESC');
    res.json({ products: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ===== ADD A PRODUCT (Admin only) =====
router.post('/', isAdmin, async (req, res) => {
  const { name, description, price, image_url } = req.body;

  if (!name || !price) {
    return res.status(400).json({ error: 'Name and price are required' });
  }

  try {
    const result = await db.query(
      'INSERT INTO products (name, description, price, image_url) VALUES ($1, $2, $3, $4) RETURNING id',
      [name, description, price, image_url || '']
    );
    res.json({ message: 'Product added successfully!', productId: result.rows[0].id });
  } catch (err) {
    res.status(500).json({ error: 'Could not add product' });
  }
});

// ===== DELETE A PRODUCT (Admin only) =====
router.delete('/:id', isAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    await db.query('DELETE FROM products WHERE id = $1', [id]);
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Could not delete product' });
  }
});

module.exports = router;
