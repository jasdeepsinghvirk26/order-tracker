const express = require('express');
const cors = require('cors');
require('dotenv').config();
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

const STATUSES = ['received', 'picking', 'ready', 'picked_up'];

// Is the server alive?
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// List all orders (with assigned employee name)
app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.id, o.customer_name, o.status, o.pickup_time,
             o.assigned_to, e.name AS assigned_name
      FROM orders o
      LEFT JOIN employees e ON o.assigned_to = e.id
      ORDER BY o.pickup_time ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create an order together with its items
app.post('/api/orders', async (req, res) => {
  const { customer_name, pickup_time, items } = req.body;

  if (!customer_name || !pickup_time || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: 'customer_name, pickup_time and a non-empty items array are required',
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const orderResult = await client.query(
      'INSERT INTO orders (customer_name, pickup_time) VALUES ($1, $2) RETURNING *',
      [customer_name, pickup_time]
    );
    const order = orderResult.rows[0];

    for (const item of items) {
      await client.query(
        'INSERT INTO order_items (order_id, item_name, quantity) VALUES ($1, $2, $3)',
        [order.id, item.item_name, item.quantity || 1]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(order);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// Move an order to a new stage
app.patch('/api/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
  }
  try {
    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Assign an order to an employee
app.patch('/api/orders/:id/assign', async (req, res) => {
  const { employee_id } = req.body;
  try {
    const result = await pool.query(
      'UPDATE orders SET assigned_to = $1 WHERE id = $2 RETURNING *',
      [employee_id, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// List employees
app.get('/api/employees', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM employees ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Dashboard: counts per stage + late orders
app.get('/api/dashboard', async (req, res) => {
  try {
    const counts = await pool.query(
      'SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status'
    );
    const late = await pool.query(`
      SELECT id, customer_name, status, pickup_time
      FROM orders
      WHERE pickup_time < NOW() AND status <> 'picked_up'
      ORDER BY pickup_time ASC
    `);

    const byStatus = { received: 0, picking: 0, ready: 0, picked_up: 0 };
    counts.rows.forEach((r) => (byStatus[r.status] = r.count));

    res.json({ byStatus, lateOrders: late.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});