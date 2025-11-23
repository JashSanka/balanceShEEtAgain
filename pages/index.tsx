import { useSession } from 'next-auth/react'
import Link from 'next/link'
import Layout from '../components/Layout'

export default function Home() {
  const { data: session } = useSession()

  return (
    <Layout showSidebar={false}>
      <div className="min-h-screen flex flex-col">
        {/* Hero Section */}
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="text-center max-w-4xl mx-auto px-4">
            <div className="mb-8">
              <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
                <span className="text-white font-bold text-2xl">₹</span>
              </div>
              <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
                Balance<span className="text-primary">ShEEt</span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
                Complete inventory and sales management for modern businesses. 
                Track sales, manage inventory, get insights, and grow your business with AI-powered analytics.
              </p>
            </div>

            {session ? (
              <div className="space-y-4">
                <Link href="/dashboard" className="btn-primary text-lg px-8 py-4 inline-block">
                  Go to Dashboard
                </Link>
                <p className="text-gray-600">
                  Welcome back, {session.user?.name || session.user?.email}!
                </p>
              </div>
            ) : (
              <div className="space-x-4">
                <Link href="/auth/register" className="btn-primary text-lg px-8 py-4">
                  Get Started Free
                </Link>
                <Link href="/auth/login" className="btn-outline text-lg px-8 py-4">
                  Sign In
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Features Section */}
        <div className="py-20 bg-gray-50">
          <div className="container-centered">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Everything you need to manage your business
              </h2>
              <p className="text-gray-600 max-w-2xl mx-auto">
                No subscriptions, no limits. All features included for every user.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="card text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📊</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Sales Analytics
                </h3>
                <p className="text-gray-600">
                  Track sales performance with interactive charts and detailed insights. 
                  Monitor trends and make data-driven decisions.
                </p>
              </div>

              <div className="card text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📦</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Inventory Management
                </h3>
                <p className="text-gray-600">
                  Keep track of stock levels with smart alerts for low inventory, 
                  overstocking, and slow-moving items.
                </p>
              </div>

              <div className="card text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🤖</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  AI Assistant
                </h3>
                <p className="text-gray-600">
                  Chat with Shubh Labh, your AI business assistant, for instant 
                  insights, forecasts, and recommendations.
                </p>
              </div>

              <div className="card text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📈</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Sales Forecasting
                </h3>
                <p className="text-gray-600">
                  Predict future sales with multiple forecasting methods and 
                  confidence intervals to plan ahead.
                </p>
              </div>

              <div className="card text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📤</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Easy Data Entry
                </h3>
                <p className="text-gray-600">
                  WhatsApp-style form interface for quick sales recording. 
                  Bulk import via CSV/Excel also supported.
                </p>
              </div>

              <div className="card text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📄</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Export & Reports
                </h3>
                <p className="text-gray-600">
                  Export your data in multiple formats (CSV, Excel, PDF) for 
                  accounting and business analysis.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Demo Section */}
        <div className="py-20">
          <div className="container-centered text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Try the Demo
            </h2>
            <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
              Experience BalanceShEEt with pre-loaded sample data. No signup required.
            </p>
            <div className="bg-gray-50 rounded-lg p-6 max-w-md mx-auto">
              <h3 className="font-semibold text-gray-900 mb-2">Demo Credentials</h3>
              <p className="text-sm text-gray-600 mb-1">Email: demo@balancesheet.local</p>
              <p className="text-sm text-gray-600 mb-4">Password: demo1234</p>
              <Link href="/auth/login" className="btn-primary w-full">
                Try Demo
              </Link>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="bg-gray-900 text-white py-12">
          <div className="container-centered text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">₹</span>
              </div>
              <span className="text-xl font-bold">BalanceShEEt</span>
            </div>
            <p className="text-gray-400 mb-4">
              Complete inventory and sales management for modern businesses
            </p>
            <p className="text-gray-500 text-sm">
              Built with Next.js, TypeScript, and Tailwind CSS
            </p>
          </div>
        </footer>
      </div>
    </Layout>
  )
}
