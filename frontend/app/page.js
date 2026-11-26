'use client';
import { useEffect, useState } from 'react';

const API = 'http://localhost:3001/api';
const STATUSES = ['received', 'picking', 'ready', 'picked_up'];
const LABELS = {
  received: 'Received',
  picking: 'Picking',
  ready: 'Ready',
  picked_up: 'Picked up',
};

export default function Home() {
  const [orders, setOrders] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [dashboard, setDashboard] = useState({ byStatus: {}, lateOrders: [] });
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    customer_name: '',
    pickup_time: '',
    item_name: '',
    quantity: 1,
  });

  async function loadAll() {
    try {
      const [o, e, d] = await Promise.all([
        fetch(`${API}/orders`).then((r) => r.json()),
        fetch(`${API}/employees`).then((r) => r.json()),
        fetch(`${API}/dashboard`).then((r) => r.json()),
      ]);
      setOrders(o);
      setEmployees(e);
      setDashboard(d);
      setError('');
    } catch {
      setError('Cannot reach the backend. Is it running on port 3001?');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function patch(url, body) {
    await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    loadAll();
  }

  const updateStatus = (id, status) =>
    patch(`${API}/orders/${id}/status`, { status });

  const assign = (id, value) =>
    patch(`${API}/orders/${id}/assign`, {
      employee_id: value === '' ? null : Number(value),
    });

  async function createOrder(ev) {
    ev.preventDefault();
    const res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: form.customer_name,
        pickup_time: form.pickup_time,
        items: [{ item_name: form.item_name, quantity: Number(form.quantity) }],
      }),
    });
    if (res.ok) {
      setForm({ customer_name: '', pickup_time: '', item_name: '', quantity: 1 });
      loadAll();
    } else {
      setError('Could not create the order. Check all fields.');
    }
  }

  const fmt = (t) => new Date(t).toLocaleString();

  return (
    <main className="page">
      <h1>Order Fulfillment Tracker</h1>
      {error && <p className="error">{error}</p>}

      <section className="cards">
        {STATUSES.map((s) => (
          <div className="card" key={s}>
            <div className="count">{dashboard.byStatus[s] ?? 0}</div>
            <div>{LABELS[s]}</div>
          </div>
        ))}
        <div className="card late">
          <div className="count">{dashboard.lateOrders.length}</div>
          <div>Late</div>
        </div>
      </section>

      <h2>New order</h2>
      <form className="form" onSubmit={createOrder}>
        <input
          placeholder="Customer name"
          value={form.customer_name}
          onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
          required
        />
        <input
          type="datetime-local"
          value={form.pickup_time}
          onChange={(e) => setForm({ ...form, pickup_time: e.target.value })}
          required
        />
        <input
          placeholder="Item"
          value={form.item_name}
          onChange={(e) => setForm({ ...form, item_name: e.target.value })}
          required
        />
        <input
          type="number"
          min="1"
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
        />
        <button type="submit">Add order</button>
      </form>

      <h2>Orders</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Customer</th>
            <th>Pickup</th>
            <th>Status</th>
            <th>Assigned to</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>{o.customer_name}</td>
              <td>{fmt(o.pickup_time)}</td>
              <td>
                <select
                  value={o.status}
                  onChange={(e) => updateStatus(o.id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {LABELS[s]}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <select
                  value={o.assigned_to ?? ''}
                  onChange={(e) => assign(o.id, e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}