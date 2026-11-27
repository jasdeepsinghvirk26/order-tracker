# Order Fulfillment Tracker

A full-stack web app for tracking grocery pickup orders from "received" to "picked up". It was inspired by my work as a PC Express supervisor, where staff need to see which orders are in progress, who is handling them, and which are running late.

![Screenshot](docs/screenshot.png)

## Features

- Create orders with a customer name, pickup time and items
- Move orders through stages: Received, Picking, Ready, Picked up
- Assign orders to employees
- Dashboard showing the count of orders in each stage and late orders
- Order and items are saved together in a database transaction

## Tech stack

- **Frontend:** Next.js (React), JavaScript, CSS
- **Backend:** Node.js, Express, REST API
- **Database:** PostgreSQL (3 related tables with foreign keys)
- **Tools:** Git, GitHub

## Database design

- `employees` (id, name, role)
- `orders` (id, customer_name, status, pickup_time, assigned_to, created_at)
- `order_items` (id, order_id, item_name, quantity)

## API endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Check the server is running |
| GET | /api/orders | List all orders |
| POST | /api/orders | Create an order with items |
| PATCH | /api/orders/:id/status | Change an order's stage |
| PATCH | /api/orders/:id/assign | Assign an employee |
| GET | /api/employees | List employees |
| GET | /api/dashboard | Counts per stage and late orders |

## Run it locally

Requirements: Node.js, PostgreSQL

1. Clone the repo
   ```
   git clone https://github.com/jasdeepsinghvirk26/order-tracker.git
   cd order-tracker
   ```
2. Create the database
   ```
   createdb order_tracker
   psql order_tracker -f database/schema.sql
   ```
3. Start the backend
   ```
   cd backend
   npm install
   ```
   Create a `.env` file in `backend`:
   ```
   PORT=3001
   DATABASE_URL=postgresql://localhost:5432/order_tracker
   ```
   Then run `node server.js`
4. Start the frontend (in a second terminal)
   ```
   cd frontend
   npm install
   npm run dev
   ```
5. Open http://localhost:3000

## What I learned

- Designing a relational database and using JOINs
- Building a REST API with validation and error handling
- Using transactions so related data is saved together
- Connecting a React frontend to a backend API