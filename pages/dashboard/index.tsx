import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import useSWR from 'swr'
import Layout from '../../components/Layout'
import ProductsForm from '../../components/ProductsForm'
import TimeSeriesChart from '../../components/TimeSeriesChart'
import KPI from '../../components/KPI'
import ShubhLabhChat from '../../components/ShubhLabhChat'

const fetcher = (url: string) => fetch(url).then(res => res.json())

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [dateRange, setDateRange] = useState('30') // days

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/login')
    }
  }, [session, status, router])

  // Fetch dashboard data
  const { data: stats } = useSWR(
    session ? `/api/stats?start=${new Date(Date.now() - parseInt(dateRange) * 24 * 60 * 60 * 1000).toISOString()}&end=${new Date().toISOString()}&granularity=daily` : null,
    fetcher
  )

  const { data: products } = useSWR(
    session ? '/api/products' : null,
    fetcher
  )

  const { data: forecast } = useSWR(
    session ? '/api/forecast?method=formula&months=3' : null,
    fetcher
  )

  if (status === 'loading') {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Layout>
    )
  }

  if (!session) {
    return null // Will redirect
  }

  // Calculate KPIs
  const totalRevenue = stats?.reduce((sum: number, day: any) => sum + day.revenue, 0) || 0
  const totalUnits = stats?.reduce((sum: number, day: any) => sum + day.units, 0) || 0
  const activeProducts = products?.filter((p: any) => p.active).length || 0
  const lowInventoryCount = products?.filter((p: any) => p.inventoryOnHand < 10).length || 0

  // Calculate growth (compare last half vs first half of period)
  const midPoint = Math.floor((stats?.length || 0) / 2)
  const firstHalf = stats?.slice(0, midPoint) || []
  const secondHalf = stats?.slice(midPoint) || []
  
  const firstHalfRevenue = firstHalf.reduce((sum: number, day: any) => sum + day.revenue, 0)
  const secondHalfRevenue = secondHalf.reduce((sum: number, day: any) => sum + day.revenue, 0)
  
  const revenueGrowth = firstHalfRevenue > 0 
    ? ((secondHalfRevenue - firstHalfRevenue) / firstHalfRevenue) * 100 
    : 0

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Welcome back, {session.user?.name || session.user?.email?.split('@')[0]}
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="input-field text-sm"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
            
            <button
              onClick={() => setIsChatOpen(true)}
              className="btn-secondary"
              data-chat-button
            >
              💬 Chat with Shubh Labh
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPI
            title="Total Revenue"
            value={`$${totalRevenue.toFixed(2)}`}
            change={revenueGrowth}
            changeLabel="vs previous period"
            icon="💰"
            color="primary"
          />
          
          <KPI
            title="Units Sold"
            value={totalUnits.toLocaleString()}
            icon="📦"
            color="accent"
          />
          
          <KPI
            title="Active Products"
            value={activeProducts}
            icon="🏷️"
            color="success"
          />
          
          <KPI
            title="Low Inventory"
            value={lowInventoryCount}
            icon="⚠️"
            color={lowInventoryCount > 0 ? "warn" : "success"}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TimeSeriesChart
            data={stats || []}
            title={`Sales Performance (Last ${dateRange} days)`}
            currency="USD"
          />
          
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Forecast</h3>
            {forecast ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Predicted Units (3 months)</p>
                    <p className="text-2xl font-bold text-primary">{forecast.predictedUnits}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Predicted Revenue</p>
                    <p className="text-2xl font-bold text-primary">${forecast.revenuePrediction}</p>
                  </div>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Method:</strong> {forecast.method}
                  </p>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Confidence Interval:</strong> {forecast.confidenceInterval.lower} - {forecast.confidenceInterval.upper} units
                  </p>
                  <p className="text-sm text-gray-600">
                    {forecast.explanation}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-32 text-gray-500">
                Loading forecast...
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <ProductsForm />

        {/* Chat Modal */}
        <ShubhLabhChat
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
        />
      </div>
    </Layout>
  )
}
