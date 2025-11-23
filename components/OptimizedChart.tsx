import React, { memo, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface ChartData {
  date: string
  sales: number
  revenue: number
  units?: number
}

interface OptimizedChartProps {
  data: ChartData[]
  isLoading?: boolean
  height?: number
}

const OptimizedChart = memo(({ data, isLoading = false, height = 400 }: OptimizedChartProps) => {
  const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null || isNaN(value)) return '$0.00'
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  
  const formatNumber = (value: number | undefined | null) => {
    if (value === undefined || value === null || isNaN(value)) return '0'
    return value.toLocaleString('en-US')
  }

  // Memoize the chart data processing
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return []
    
    // Limit data points for better performance (show every nth point for large datasets)
    if (data.length > 100) {
      const step = Math.ceil(data.length / 50) // Show max 50 points
      return data.filter((_, index) => index % step === 0)
    }
    
    return data
  }, [data, isLoading])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-500">Loading chart...</p>
        </div>
      </div>
    )
  }

  if (!chartData || chartData.length === 0) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <div className="text-center text-gray-500">
          <div className="text-4xl mb-2">📊</div>
          <p>No sales data available for the selected period</p>
          <p className="text-sm mt-2">Try selecting a different time range or add some sales data</p>
        </div>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis 
          dataKey="date" 
          tick={{ fontSize: 12 }}
          tickFormatter={(value) => {
            const date = new Date(value)
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          }}
          stroke="#666"
        />
        <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="#666" />
        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} stroke="#666" />
        <Tooltip 
          labelFormatter={(value) => {
            const date = new Date(value)
            return date.toLocaleDateString('en-US', { 
              weekday: 'short', 
              month: 'short', 
              day: 'numeric' 
            })
          }}
          formatter={(value: any, name: string) => [
            name === 'revenue' ? formatCurrency(Number(value) || 0) : formatNumber(Number(value) || 0),
            name === 'revenue' ? 'Revenue' : 'Sales Count'
          ]}
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
          }}
        />
        <Legend />
        <Line 
          yAxisId="left"
          type="monotone" 
          dataKey="sales" 
          stroke="#3B82F6" 
          strokeWidth={2}
          name="Sales Count"
          dot={false} // Remove dots for better performance
          activeDot={{ r: 6, stroke: '#3B82F6', strokeWidth: 2 }}
        />
        <Line 
          yAxisId="right"
          type="monotone" 
          dataKey="revenue" 
          stroke="#10B981" 
          strokeWidth={2}
          name="Revenue"
          dot={false} // Remove dots for better performance
          activeDot={{ r: 6, stroke: '#10B981', strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
})

OptimizedChart.displayName = 'OptimizedChart'

export default OptimizedChart
