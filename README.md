# FarmDirect – Farmer-to-Customer Direct Marketplace (MERN Stack)

FarmDirect is a full-stack Indian agricultural marketplace built exclusively on the **MERN stack** (**MongoDB, Express.js, React.js, Node.js**). It connects verified local farmers directly with customers using transparent **Indian Rupee (₹ INR)** pricing, clear unit-based quantities (`kg`, `gram`, `litre`, `piece`, `dozen`, `bundle`), role-based dashboards, and zero middlemen.

---

## Tech Stack

- **Database:** MongoDB + Mongoose ODM
- **Backend:** Node.js + Express.js
- **Frontend:** React.js + Vite + React Router + Axios
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) + `bcryptjs`
- **Dev Orchestration:** `concurrently` (single-command full-stack startup)
- **Currency Formatting:** `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`

---

## Project Structure

```text
FarmDirect/
├── client/
│   ├── public/
│   │   ├── images/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   ├── seedAdmin.js
│   └── server.js
├── .gitignore
├── package.json
└── README.md
```

---

## Prerequisites & Setup

1. **Node.js** (v18+ recommended) and **MongoDB** running locally (`mongodb://127.0.0.1:27017/farmdirect`) or via MongoDB Atlas.
2. **Environment Configuration:**
   If `server/.env` does not already exist, copy `server/.env.example` to `server/.env` and configure your secrets:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/farmdirect
   JWT_SECRET=replace_with_a_long_random_secret
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=ChangeThisPassword123
   ```

---

## Root Commands (Single Workspace)

Run all commands from the `FarmDirect/` root folder:

- **Install root, client, and server dependencies:**
  ```bash
  npm run install-all
  ```

- **Seed the default Administrator account from `server/.env`:**
  ```bash
  npm run seed
  ```

- **Start BOTH Express server (`http://localhost:5000`) and React client (`http://localhost:5173`) concurrently:**
  ```bash
  npm run dev
  ```

- **Build the React frontend for production:**
  ```bash
  npm run build
  ```

---

## Core Modules & Features

### 1. Authentication & Role-Based Access Control
- Roles: `customer`, `farmer`, `admin`
- Passwords hashed with `bcryptjs` and authenticated via JWT
- Protected frontend and backend routes
- Newly registered farmers start with `pending` approval status; only `approved` farmers can add or manage products

### 2. Customer Experience
- Browse, search by produce name, and filter by agricultural category
- View detailed produce info, INR per-unit rates, farm origin, and ratings
- Add to cart, update quantities, remove items, and place orders via Cash on Delivery
- View order history and submit verified 1–5 star product reviews

### 3. Farmer Dashboard
- View farm profile and approval status (`pending`, `approved`, `rejected`)
- Add, edit, and delete produce listings with ₹ INR pricing and clear units (`kg`, `gram`, `litre`, `piece`, `dozen`, `bundle`)
- View incoming orders and update fulfilment status (`Pending` → `Confirmed` → `Shipped` → `Delivered` / `Cancelled`)
- Track total INR sales revenue and delivered earnings

### 4. Admin Console
- Platform analytics: Total users, farmers, pending farmer applications, products, orders, and total INR platform revenue
- Approve or reject farmer registrations
- Activate or deactivate user accounts
- Manage marketplace product availability
- Monitor all platform orders
