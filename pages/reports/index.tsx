import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import useSWR from 'swr'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import Layout from '../../components/Layout'
import OptimizedChart from '../../components/OptimizedChart'

const fetcher = (url: string) => fetch(url).then(res => res.json())

interface ProductStats {
  productId: string
  productName: string
  totalSales: number
  totalRevenue: number
  totalUnits: number
  averagePrice: number
  salesCount: number
  trend: 'up' | 'down' | 'stable'
  trendPercentage: number
}

interface TimeSeriesData {
  date: string
  sales: number
  revenue: number
  units: number
}

const COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16']

export default function Reports() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [timeRange, setTimeRange] = useState('30')
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'overview' | 'products'>('overview')

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/login')
    }
  }, [session, status, router])

  // Fetch overall stats with optimized caching
  const { data: overallStats, error: overallError, isLoading: statsLoading } = useSWR(
    session ? `/api/stats?days=${timeRange}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000, // Cache for 1 minute
      errorRetryCount: 2
    }
  )

  // Fetch product-specific stats
  const { data: productStats, error: productError, isLoading: productsLoading } = useSWR(
    session ? `/api/stats/products?days=${timeRange}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
      errorRetryCount: 2
    }
  )

  // Auto-select first product when products are loaded
  useEffect(() => {
    if (productStats && productStats.length > 0 && !selectedProduct) {
      setSelectedProduct(productStats[0].productId)
    }
  }, [productStats, selectedProduct])

  // Fetch individual product data when selected
  const { data: individualProductData, error: individualError, isLoading: individualLoading } = useSWR(
    session && selectedProduct ? `/api/stats/products/${selectedProduct}?days=${timeRange}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
      errorRetryCount: 2
    }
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

  if (!session) return null

  const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null || isNaN(value)) return '$0.00'
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  
  const formatNumber = (value: number | undefined | null) => {
    if (value === undefined || value === null || isNaN(value)) return '0'
    return value.toLocaleString('en-US')
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sales Reports</h1>
            <p className="text-gray-600 mt-1">
              Comprehensive analytics and insights for your business
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="input-field text-sm"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="365">Last year</option>
            </select>
            
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('overview')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  viewMode === 'overview' 
                    ? 'bg-white text-primary shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setViewMode('products')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  viewMode === 'products' 
                    ? 'bg-white text-primary shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                By Products
              </button>
            </div>
          </div>
        </div>

        {/* Overview Mode */}
        {viewMode === 'overview' && (
          <>
            {/* Helpful hint for sales performance */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 mb-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="text-blue-600 mr-3 text-xl">📊</div>
                  <div>
                    <p className="text-blue-900 font-semibold">Want to see individual product sales performance?</p>
                    <p className="text-blue-700 text-sm mt-1">
                      Get detailed analytics, trends, and insights for each product over the last {timeRange} days.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setViewMode('products')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
                  View By Products →
                </button>
              </div>
            </div>
            {/* Overall KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {overallStats ? formatCurrency(overallStats.totalRevenue) : '-'}
                    </p>
                  </div>
                  <div className="text-3xl">💰</div>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Sales</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {overallStats ? formatNumber(overallStats.totalSales) : '-'}
                    </p>
                  </div>
                  <div className="text-3xl">📊</div>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Units Sold</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {overallStats ? formatNumber(overallStats.totalUnits) : '-'}
                    </p>
                  </div>
                  <div className="text-3xl">📦</div>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Avg. Order Value</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {overallStats && overallStats.totalSales > 0 && overallStats.totalRevenue 
                        ? formatCurrency(overallStats.totalRevenue / overallStats.totalSales) 
                        : '-'}
                    </p>
                  </div>
                  <div className="text-3xl">💳</div>
                </div>
              </div>
            </div>

            {/* Overall Sales & Revenue Chart */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Sales & Revenue Trends</h2>
                {statsLoading && (
                  <div className="flex items-center text-sm text-gray-500">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                    Loading...
                  </div>
                )}
              </div>
              {overallError ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-center text-red-500">
                    <div className="text-4xl mb-2">⚠️</div>
                    <p>Error loading chart data</p>
                    <p className="text-sm mt-2">Please try refreshing the page</p>
                  </div>
                </div>
              ) : (
                <OptimizedChart 
                  data={overallStats?.timeSeries || []}
                  isLoading={statsLoading}
                  height={400}
                />
              )}
            </div>

            {/* Top Products */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Revenue by Product */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">Revenue by Product</h2>
                  {productsLoading && (
                    <div className="flex items-center text-sm text-gray-500">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                      Updating...
                    </div>
                  )}
                </div>
                {productsLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                      <p className="text-sm text-gray-500">Loading products...</p>
                    </div>
                  </div>
                ) : productStats?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={productStats.slice(0, 8)}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={false}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="totalRevenue"
                        animationBegin={0}
                        animationDuration={800}
                      >
                        {productStats.slice(0, 8).map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload
                            const percentage = ((data.totalRevenue / (productStats.reduce((sum: number, p: any) => sum + p.totalRevenue, 0))) * 100).toFixed(1)
                            
                            return (
                              <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
                                <p className="font-semibold text-gray-900 mb-2">{data.productName}</p>
                                <div className="space-y-1 text-sm">
                                  <p className="text-gray-700">
                                    <span className="font-medium">Revenue:</span> {formatCurrency(data.totalRevenue)}
                                  </p>
                                  <p className="text-gray-700">
                                    <span className="font-medium">Percentage:</span> {percentage}%
                                  </p>
                                  <p className="text-gray-700">
                                    <span className="font-medium">Units Sold:</span> {formatNumber(data.totalUnits)}
                                  </p>
                                  <p className="text-gray-700">
                                    <span className="font-medium">Sales Count:</span> {formatNumber(data.totalSales)}
                                  </p>
                                </div>
                              </div>
                            )
                          }
                          return null
                        }}
                      />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36}
                        formatter={(value: any, entry: any) => (
                          <span style={{ color: entry.color, fontSize: '12px' }}>
                            {entry.payload?.productName || value}
                          </span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    No product data available
                  </div>
                )}
              </div>

              {/* Top Products Table */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">Top Performing Products</h2>
                  <span className="text-sm text-gray-500">
                    Last {timeRange} days
                  </span>
                </div>
                {productStats?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Units</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Trend</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {productStats.slice(0, 5).map((product: ProductStats) => (
                          <tr key={product.productId} className="hover:bg-gray-50">
                            <td className="px-4 py-2 text-sm text-gray-900">{product.productName}</td>
                            <td className="px-4 py-2 text-sm text-gray-900">{formatCurrency(product.totalRevenue)}</td>
                            <td className="px-4 py-2 text-sm text-gray-900">{formatNumber(product.totalUnits)}</td>
                            <td className="px-4 py-2 text-sm">
                              {product.trend === 'up' && (
                                <span className="inline-flex items-center text-green-600">
                                  <span className="mr-1">↗</span>
                                  +{product.trendPercentage ? product.trendPercentage.toFixed(1) : '0.0'}%
                                </span>
                              )}
                              {product.trend === 'down' && (
                                <span className="inline-flex items-center text-red-600">
                                  <span className="mr-1">↘</span>
                                  -{product.trendPercentage ? product.trendPercentage.toFixed(1) : '0.0'}%
                                </span>
                              )}
                              {product.trend === 'stable' && (
                                <span className="inline-flex items-center text-gray-500">
                                  <span className="mr-1">→</span>
                                  Stable
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-32 text-gray-500">
                    No product data available
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Products Mode - Enhanced Sales Performance */}
        {viewMode === 'products' && (
          <>
            {/* Performance Overview */}
            {productStats?.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg p-4">
                  <div className="text-sm opacity-90">Total Products</div>
                  <div className="text-2xl font-bold">{productStats.length}</div>
                  <div className="text-xs opacity-75 mt-1">Active products with sales</div>
                </div>
                <div className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg p-4">
                  <div className="text-sm opacity-90">Best Performer</div>
                  <div className="text-lg font-bold truncate">{productStats[0]?.productName}</div>
                  <div className="text-xs opacity-75 mt-1">{formatCurrency(productStats[0]?.totalRevenue || 0)}</div>
                </div>
                <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg p-4">
                  <div className="text-sm opacity-90">Growth Leaders</div>
                  <div className="text-2xl font-bold">
                    {productStats.filter((p: ProductStats) => p.trend === 'up').length}
                  </div>
                  <div className="text-xs opacity-75 mt-1">Products trending up</div>
                </div>
                <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg p-4">
                  <div className="text-sm opacity-90">Avg. Performance</div>
                  <div className="text-lg font-bold">
                    {formatCurrency((productStats.reduce((sum: number, p: ProductStats) => sum + p.totalRevenue, 0) / productStats.length) || 0)}
                  </div>
                  <div className="text-xs opacity-75 mt-1">Revenue per product</div>
                </div>
              </div>
            )}

            {/* Product Selection */}
            <div className="card">
              <div className="mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">Product Performance Analysis</h2>
                    <p className="text-gray-600 text-sm mt-1">Last {timeRange} days • Click any product for detailed insights</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <select 
                      className="text-sm border border-gray-300 rounded-lg px-3 py-1"
                      onChange={(e) => {
                        const sortBy = e.target.value
                        // You can add sorting logic here
                      }}
                    >
                      <option value="revenue">Sort by Revenue</option>
                      <option value="units">Sort by Units</option>
                      <option value="growth">Sort by Growth</option>
                      <option value="name">Sort by Name</option>
                    </select>
                    <button className="text-sm bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700">
                      📊 Compare
                    </button>
                  </div>
                </div>
              </div>
              {productsLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                    <p className="text-sm text-gray-500">Loading products...</p>
                  </div>
                </div>
              ) : productStats?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {productStats.map((product: ProductStats, index: number) => (
                  <button
                    key={product.productId}
                    onClick={() => setSelectedProduct(product.productId)}
                    className={`relative p-5 border rounded-xl text-left transition-all duration-200 hover:shadow-lg ${
                      selectedProduct === product.productId
                        ? 'border-blue-500 bg-blue-50 shadow-md ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    {/* Rank Badge */}
                    <div className="absolute top-3 right-3">
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                        index === 0 ? 'bg-yellow-100 text-yellow-800' :
                        index === 1 ? 'bg-gray-100 text-gray-700' :
                        index === 2 ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-50 text-gray-600'
                      }`}>
                        #{index + 1}
                      </span>
                    </div>

                    <div className="pr-8">
                      <h3 className="font-semibold text-gray-900 text-lg mb-2 truncate">{product.productName}</h3>
                      
                      {/* Revenue */}
                      <div className="mb-3">
                        <div className="text-2xl font-bold text-green-600">{formatCurrency(product.totalRevenue)}</div>
                        <div className="text-xs text-gray-500">Total Revenue</div>
                      </div>

                      {/* Units & Average */}
                      <div className="grid grid-cols-2 gap-3 mb-3">
                        <div>
                          <div className="text-sm font-semibold text-gray-900">{formatNumber(product.totalUnits)}</div>
                          <div className="text-xs text-gray-500">Units Sold</div>
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-gray-900">
                            {formatCurrency(product.totalRevenue / (product.totalUnits || 1))}
                          </div>
                          <div className="text-xs text-gray-500">Avg Price</div>
                        </div>
                      </div>

                      {/* Trend */}
                      <div className="flex items-center justify-between">
                        <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                          product.trend === 'up' ? 'bg-green-100 text-green-800' :
                          product.trend === 'down' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {product.trend === 'up' ? '📈' : product.trend === 'down' ? '📉' : '➡️'} 
                          {product.trendPercentage ? product.trendPercentage.toFixed(1) : '0.0'}%
                        </span>
                        <div className="text-xs text-gray-400">
                          {product.salesCount || 0} sales
                        </div>
                      </div>
                    </div>
                  </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-48 text-gray-500">
                  <div className="text-center max-w-md">
                    <div className="text-4xl mb-4">📊</div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Product Sales Data</h3>
                    <p className="text-gray-600 mb-4">
                      No sales records found for the selected {timeRange}-day period. 
                    </p>
                    <div className="space-y-2 text-sm text-gray-500">
                      <p>• Try selecting a longer time range</p>
                      <p>• Add some sales records first</p>
                      <p>• Check if your products have recent sales</p>
                    </div>
                    <button
                      onClick={() => setViewMode('overview')}
                      className="mt-4 text-blue-600 hover:text-blue-800 text-sm underline"
                    >
                      ← Back to Overview
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Individual Product Analysis */}
            {selectedProduct && (
              <>
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl p-6 mb-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">
                        {productStats.find((p: ProductStats) => p.productId === selectedProduct)?.productName || 'Product Analysis'}
                      </h2>
                      <p className="opacity-90">Detailed performance insights for the last {timeRange} days</p>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold">
                        {formatCurrency(productStats.find((p: ProductStats) => p.productId === selectedProduct)?.totalRevenue || 0)}
                      </div>
                      <div className="text-sm opacity-75">Total Revenue</div>
                    </div>
                  </div>
                </div>

                {individualError ? (
                  <div className="card">
                    <div className="flex items-center justify-center h-32 text-red-500">
                      <div className="text-center">
                        <div className="text-4xl mb-2">⚠️</div>
                        <p>Error loading product data</p>
                        <button 
                          onClick={() => window.location.reload()} 
                          className="mt-2 text-sm underline"
                        >
                          Try again
                        </button>
                      </div>
                    </div>
                  </div>
                ) : individualLoading ? (
                  <div className="card">
                    <div className="flex items-center justify-center h-32">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-3"></div>
                        <p className="text-gray-600 font-medium">Loading detailed analytics...</p>
                        <p className="text-sm text-gray-500 mt-1">Analyzing sales patterns and trends</p>
                      </div>
                    </div>
                  </div>
                ) : individualProductData ? (
              <>
                {/* Quick Insights */}
                <div className="card mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">📊 Quick Insights</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="text-blue-600 text-sm font-medium mb-1">Performance Rank</div>
                      <div className="text-2xl font-bold text-blue-900">
                        #{(productStats.findIndex((p: ProductStats) => p.productId === selectedProduct) + 1) || 'N/A'}
                      </div>
                      <div className="text-xs text-blue-700">Out of {productStats.length} products</div>
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="text-green-600 text-sm font-medium mb-1">Market Share</div>
                      <div className="text-2xl font-bold text-green-900">
                        {((productStats.find((p: ProductStats) => p.productId === selectedProduct)?.totalRevenue || 0) / 
                          (productStats.reduce((sum: number, p: ProductStats) => sum + p.totalRevenue, 0) || 1) * 100).toFixed(1)}%
                      </div>
                      <div className="text-xs text-green-700">Of total revenue</div>
                    </div>
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <div className="text-purple-600 text-sm font-medium mb-1">Sales Frequency</div>
                      <div className="text-2xl font-bold text-purple-900">
                        {((productStats.find((p: ProductStats) => p.productId === selectedProduct)?.salesCount || 0) / parseInt(timeRange) * 7).toFixed(1)}
                      </div>
                      <div className="text-xs text-purple-700">Sales per week</div>
                    </div>
                  </div>
                </div>

                {/* Product KPIs */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Product Revenue</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatCurrency(individualProductData.totalRevenue)}
                        </p>
                      </div>
                      <div className="text-3xl">💰</div>
                    </div>
                  </div>

                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Units Sold</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatNumber(individualProductData.totalUnits)}
                        </p>
                      </div>
                      <div className="text-3xl">📦</div>
                    </div>
                  </div>

                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Avg. Price</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatCurrency(individualProductData.averagePrice)}
                        </p>
                      </div>
                      <div className="text-3xl">💳</div>
                    </div>
                  </div>

                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Sales Count</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatNumber(individualProductData.salesCount)}
                        </p>
                      </div>
                      <div className="text-3xl">📊</div>
                    </div>
                  </div>
                </div>

                {/* Product Time Series */}
                <div className="card">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">
                    {individualProductData.productName} - Sales & Revenue Trends
                  </h2>
                  {individualProductData.timeSeries?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={400}>
                      <LineChart data={individualProductData.timeSeries}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        />
                        <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                        <Tooltip 
                          labelFormatter={(value) => new Date(value).toLocaleDateString('en-US', { 
                            weekday: 'short', 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                          formatter={(value: any, name: string) => [
                            name === 'revenue' ? formatCurrency(Number(value) || 0) : formatNumber(Number(value) || 0),
                            name === 'revenue' ? 'Revenue' : name === 'units' ? 'Units Sold' : 'Sales Count'
                          ]}
                        />
                        <Legend />
                        <Line 
                          yAxisId="left"
                          type="monotone" 
                          dataKey="sales" 
                          stroke="#3B82F6" 
                          strokeWidth={2}
                          name="Sales Count"
                          dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                        />
                        <Line 
                          yAxisId="right"
                          type="monotone" 
                          dataKey="revenue" 
                          stroke="#10B981" 
                          strokeWidth={2}
                          name="Revenue"
                          dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                        />
                        <Line 
                          yAxisId="left"
                          type="monotone" 
                          dataKey="units" 
                          stroke="#F59E0B" 
                          strokeWidth={2}
                          name="Units Sold"
                          dot={{ fill: '#F59E0B', strokeWidth: 2, r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-gray-500">
                      No sales data available for this product in the selected time range
                    </div>
                  )}
                </div>
                </>
                ) : (
                  <div className="card">
                    <div className="flex items-center justify-center h-32 text-gray-500">
                      <div className="text-center">
                        <div className="text-4xl mb-2">📊</div>
                        <p>Select a product to view detailed analysis</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </Layout>
  )
}
