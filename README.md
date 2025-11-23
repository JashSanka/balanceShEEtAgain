# BalanceShEEt

Complete inventory and sales management application for modern businesses. Track sales, manage inventory, get insights, and grow your business with AI-powered analytics.

## ✨ Features

- **📊 Sales Analytics** - Interactive charts and detailed insights
- **📦 Inventory Management** - Smart alerts for low inventory and overstocking
- **🤖 AI Assistant** - Chat with Shubh Labh for business insights and forecasts
- **📈 Sales Forecasting** - Multiple forecasting methods with confidence intervals
- **📤 Easy Data Entry** - WhatsApp-style form interface with bulk CSV/Excel import
- **📄 Export & Reports** - Export data in CSV, Excel, PDF formats
- **🔐 User Authentication** - Secure login with per-user data isolation
- **📱 Responsive Design** - Works on desktop, tablet, and mobile

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

1. **Clone and navigate to the project**
   ```bash
   cd /Users/jashsanka/Documents/programming/balancaSheet
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Edit `.env.local` and update the values:
   ```env
   DATABASE_URL="file:./dev.db"
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="your-secret-key-here"
   ```

4. **Set up the database**
   ```bash
   npx prisma migrate dev --name init
   ```

5. **Seed the database with demo data**
   ```bash
   npm run db:seed
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

7. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 Demo Credentials

Try the application with pre-loaded sample data:

- **Email:** `demo@balancesheet.local`
- **Password:** `demo1234`

## 📖 Usage Guide

### Getting Started

1. **Sign Up/Login** - Create a new account or use demo credentials
2. **Dashboard** - View your sales overview, KPIs, and forecasts
3. **Record Sales** - Use the WhatsApp-style form to quickly add sales data
4. **View Analytics** - Check charts and trends in the dashboard
5. **Chat with AI** - Click "Chat with Shubh Labh" for insights and advice
6. **Export Data** - Download your data in various formats

### Recording Sales

The ProductsForm component provides an intuitive interface:

- **Product Name** - Auto-completes from existing products
- **Date** - Defaults to today
- **Units Sold** - Number of items sold
- **Revenue** - Total revenue from the sale
- **Inventory** - Optional current inventory count

You can:
- Add multiple rows for batch entry
- Save individual rows or all at once
- Import data via CSV/Excel (coming soon)

### Inventory Alerts

The system automatically generates alerts for:
- **Low Inventory** - Products with less than 10 units
- **Overstocking** - Products with more than 1000 units
- **Slow Moving** - Products with no sales in 30+ days
- **High Performers** - Top selling products

### AI Assistant (Shubh Labh)

Chat with the AI assistant for:
- Business insights and recommendations
- Sales forecasts and trends
- Inventory optimization advice
- General business questions

### Forecasting

Multiple forecasting methods available:
- **Formula-based** - Uses growth rate calculations
- **Moving Average** - Based on historical averages
- **Linear Regression** - Trend-based predictions

Each forecast includes confidence intervals and explanations.

## 🛠️ Development

### Project Structure

```
balancaSheet/
├── components/          # React components
│   ├── Layout.tsx      # Main layout wrapper
│   ├── Navbar.tsx      # Navigation bar
│   ├── Sidebar.tsx     # Sidebar navigation
│   ├── ProductsForm.tsx # Sales entry form
│   ├── TimeSeriesChart.tsx # Charts
│   ├── KPI.tsx         # KPI cards
│   ├── AlertsBar.tsx   # Alerts display
│   └── ShubhLabhChat.tsx # AI chatbot
├── pages/              # Next.js pages
│   ├── api/           # API routes
│   ├── auth/          # Authentication pages
│   ├── dashboard/     # Dashboard pages
│   └── index.tsx      # Landing page
├── lib/               # Utility libraries
│   ├── db.ts          # Database client
│   ├── validators.ts  # Input validation
│   ├── alerts/        # Alert generation
│   └── forecast.ts    # Forecasting logic
├── prisma/            # Database schema and migrations
├── styles/            # CSS styles
└── public/            # Static assets
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run test` - Run tests
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with demo data
- `npm run db:studio` - Open Prisma Studio

### API Endpoints

#### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/[...nextauth]` - NextAuth endpoints

#### Products
- `GET /api/products` - List user's products
- `POST /api/products` - Create new product
- `GET /api/products/[id]` - Get product details
- `PUT /api/products/[id]` - Update product
- `DELETE /api/products/[id]` - Delete product

#### Sales
- `POST /api/sales/batch` - Batch create sales records

#### Analytics
- `GET /api/stats` - Sales statistics and charts data
- `GET /api/forecast` - Sales forecasting
- `GET /api/alerts` - Inventory and business alerts

#### AI & Export
- `POST /api/shubh-labh` - AI chatbot responses
- `GET /api/export` - Data export in various formats

### Database Schema

The application uses SQLite with Prisma ORM:

- **User** - User accounts and authentication
- **Product** - Product catalog with inventory tracking
- **SaleRecord** - Individual sales transactions
- **Upload** - File upload tracking (future feature)

## 🧪 Testing

Run the test suite:

```bash
npm run test
```

For watch mode during development:

```bash
npm run test:watch
```

## 📦 Deployment

### Build for Production

```bash
npm run build
npm run start
```

### Environment Variables for Production

Ensure these are set in your production environment:

```env
DATABASE_URL="your-production-database-url"
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="your-production-secret"
```

## 🔧 Troubleshooting

### Common Issues

**Database Connection Error**
- Ensure SQLite file permissions are correct
- Run `npx prisma migrate dev` to create the database

**NextAuth Configuration Error**
- Check `NEXTAUTH_SECRET` is set in `.env.local`
- Verify `NEXTAUTH_URL` matches your development URL

**Module Not Found Errors**
- Run `npm install` to ensure all dependencies are installed
- Clear `node_modules` and reinstall if issues persist

**Build Errors**
- Check TypeScript errors with `npm run lint`
- Ensure all environment variables are set

### Getting Help

1. Check the console for error messages
2. Verify all environment variables are set correctly
3. Ensure the database is properly migrated and seeded
4. Check that all dependencies are installed

## 🏗️ Architecture

### Tech Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes, Prisma ORM
- **Database:** SQLite (development), PostgreSQL (production ready)
- **Authentication:** NextAuth.js with credentials provider
- **Charts:** Recharts
- **Export:** PapaParse, XLSX, jsPDF, html2canvas
- **State Management:** React hooks + SWR for data fetching

### Key Design Decisions

- **No Subscriptions:** All features included for every user
- **Per-User Data Isolation:** Each user only sees their own data
- **WhatsApp-style Forms:** Familiar, mobile-friendly data entry
- **AI-Powered Insights:** Rule-based chatbot for business advice
- **Export-First:** Multiple export formats for accounting integration
- **Responsive Design:** Mobile-first approach with desktop optimization

## 📄 License

This project is private and proprietary.

## 🤝 Contributing

This is a private project. For questions or support, please contact the development team.

---

**BalanceShEEt** - Complete inventory and sales management for modern businesses.
