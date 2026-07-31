const express = require('express');
const router = express.Router();
const db = require('./database');

// ===== GET ALL PRODUCTS =====
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM products ORDER BY id DESC');
    res.json({ products: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ===== ADD A PRODUCT (WITHOUT CATEGORY) =====
router.post('/', async (req, res) => {
  const { name, description, price, image_url } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: 'Name and price are required' });
  }

  try {
    const result = await db.query(
      'INSERT INTO products (name, description, price, image_url) VALUES ($1, $2, $3, $4) RETURNING id',
      [name, description, price, image_url || '']
    );
    res.json({ message: 'Product added!', productId: result.rows[0].id });
  } catch (err) {
    console.error('Product add error:', err);
    res.status(500).json({ error: 'Could not add product' });
  }
});

// ===== DELETE A PRODUCT =====
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = $1', [req.params.id]);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Could not delete product' });
  }
});

module.exports = router;
