<div align="center">

# 🚛 TransitOps
### Intelligent Fleet Management Platform

<p align="center">
A modern, scalable fleet management platform built to streamline vehicle operations, driver management, trip tracking, maintenance scheduling, and financial insights.
</p>

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript)
![Express](https://img.shields.io/badge/Express.js-black?style=for-the-badge&logo=express)
![Supabase](https://img.shields.io/badge/Supabase-Database-green?style=for-the-badge&logo=supabase)
![TurboRepo](https://img.shields.io/badge/TurboRepo-Monorepo-red?style=for-the-badge&logo=turborepo)

</div>

---

# 📖 Overview

TransitOps is a full-stack fleet management solution designed to simplify transportation operations for organizations of all sizes.

It provides a centralized dashboard for managing:

- 🚚 Fleet Vehicles
- 👨‍✈️ Drivers
- 🛣️ Trips
- 🔧 Vehicle Maintenance
- 💰 Expenses
- 📊 Business Analytics
- 🔐 Secure Authentication

Built with a modern monorepo architecture, TransitOps focuses on scalability, performance, maintainability, and an intuitive user experience.

---

# ✨ Key Features

## 🔐 Authentication

- Secure Login & Registration
- JWT Authentication
- Password Hashing using bcrypt
- Role-Based Access Control (RBAC)

Supported Roles:

- Fleet Manager
- Driver
- Safety Officer
- Financial Analyst

---

## 🚚 Vehicle Management

- Register new vehicles
- Update vehicle information
- Track vehicle status
- Maintain complete fleet inventory

---

## 👨‍✈️ Driver Management

- Driver registration
- Driver profile management
- Assign drivers to trips
- Driver status monitoring

---

## 🛣️ Trip Management

- Create trips
- Track active trips
- View trip history
- Manage trip lifecycle

---

## 🔧 Maintenance Management

- Schedule maintenance
- Track service history
- Record maintenance costs
- Preventive maintenance planning

---

## 💰 Expense Tracking

- Fuel expenses
- Repair expenses
- Operational costs
- Expense reports

---

## 📊 Dashboard & Analytics

- Fleet overview
- Driver statistics
- Vehicle utilization
- Maintenance insights
- Expense summaries
- Operational metrics

---

# 🏗️ Project Architecture

```
TransitOps
│
├── apps
│   ├── web            → Next.js Frontend
│   └── backend        → Express API
│
├── packages           → Shared packages
│
├── .github            → GitHub Actions
│
└── docs               → Documentation
```

---

# 🖥️ Frontend

Built using **Next.js 16** with modern UI practices.

### Technologies

- Next.js
- React
- TypeScript
- CSS Modules
- Turbopack

### Features

- Responsive Design
- Authentication UI
- Dashboard
- Forms
- Modern Layout
- Fast Navigation

---

# ⚙️ Backend

REST API built with Express.js.

### Technologies

- Express.js
- TypeScript
- JWT
- bcrypt
- Supabase SDK

### Responsibilities

- Authentication
- Authorization
- CRUD APIs
- Business Logic
- Validation
- Database Communication

---

# 🗄️ Database

Powered by **Supabase PostgreSQL**

### Tables

- Users
- Vehicles
- Drivers
- Trips
- Maintenance
- Expenses

### Features

- PostgreSQL
- Row Level Security
- Secure API Access
- Cloud Hosted
- Scalable Database

---

# 🔒 Security

- JWT Authentication
- Password Hashing
- Protected Routes
- Role-Based Authorization
- Secure Environment Variables

---

# 🚀 Tech Stack

| Category | Technology |
|-----------|------------|
| Frontend | Next.js 16 |
| Language | TypeScript |
| Backend | Express.js |
| Database | Supabase PostgreSQL |
| Authentication | JWT |
| Password Security | bcrypt |
| Package Manager | pnpm |
| Monorepo | TurboRepo |
| Version Control | Git & GitHub |
| CI | GitHub Actions |

---

# 📂 Folder Structure

```
apps/

├── web/
│   ├── app/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── config/
│   │   ├── controllers/
│   │   └── index.ts
│   └── package.json
```

---

# ⚡ Getting Started

## Clone Repository

```bash
git clone https://github.com/yourusername/TransitOps.git

cd TransitOps
```

---

## Install Dependencies

```bash
pnpm install
```

---

## Run Development Server

```bash
pnpm dev
```

---

## Build

```bash
pnpm build
```

---

# 🔑 Environment Variables

Backend

```env
SUPABASE_URL=your_supabase_url

SUPABASE_KEY=your_supabase_key

JWT_SECRET=your_jwt_secret
```

---

# 🚀 CI/CD

GitHub Actions automatically:

- Installs dependencies
- Builds the project
- Validates every Pull Request
- Ensures production-ready code quality

---

# 💡 Why TransitOps?

Traditional fleet management systems are often fragmented, making it difficult to monitor operations efficiently.

TransitOps centralizes fleet management into a single platform, enabling organizations to:

- Improve operational efficiency
- Reduce maintenance costs
- Monitor vehicle performance
- Manage drivers effectively
- Track expenses
- Make data-driven decisions

---

# 🌟 Future Improvements

- Live GPS Tracking
- Real-Time Notifications
- Predictive Maintenance
- AI-based Route Optimization
- Fuel Consumption Analytics
- Mobile Application
- Reports Export (PDF/Excel)
- Multi-Organization Support

---

# 👥 Team

Built with ❤️ during the **Odoo Hackathon 2026**.

---

<div align="center">

### ⭐ If you like this project, consider giving it a star!

Made with ❤️ using Next.js, Express, Supabase & TurboRepo.

</div>
