import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface ChartData {
  date: string
  sales: number
  revenue: number
  units?: number
}

interface ProductAnalyticsChartProps {
  data: ChartData[]
  title: string
  type?: 'line' | 'bar'
  showUnits?: boolean
}

export default function ProductAnalyticsChart({ 
  data, 
  title, 
  type = 'line',
  showUnits = false 
}: ProductAnalyticsChartProps) {
  const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null || isNaN(value)) return '$0.00'
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  
  const formatNumber = (value: number | undefined | null) => {
    if (value === undefined || value === null || isNaN(value)) return '0'
    return value.toLocaleString('en-US')
  }

  const formatDate = (value: string) => {
    const date = new Date(value)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900 mb-2">
            {new Date(label).toLocaleDateString('en-US', { 
              weekday: 'short', 
              month: 'short', 
              day: 'numeric' 
            })}
          </p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              <span className="font-medium">{entry.name}:</span>{' '}
              {entry.dataKey === 'revenue' 
                ? formatCurrency(entry.value)
                : formatNumber(entry.value)
              }
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  if (!data || data.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          <div className="text-center">
            <div className="text-4xl mb-2">📊</div>
            <p>No data available for the selected period</p>
          </div>
        </div>
      </div>
    )
  }

  const Chart = type === 'bar' ? BarChart : LineChart
  const DataComponent = type === 'bar' ? Bar : Line

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={400}>
        <Chart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12 }}
            tickFormatter={formatDate}
            stroke="#666"
          />
          <YAxis 
            yAxisId="left" 
            tick={{ fontSize: 12 }}
            stroke="#666"
          />
          <YAxis 
            yAxisId="right" 
            orientation="right" 
            tick={{ fontSize: 12 }}
            stroke="#666"
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          
          {type === 'line' ? (
            <>
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="sales" 
                stroke="#3B82F6" 
                strokeWidth={2}
                name="Sales Count"
                dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#3B82F6', strokeWidth: 2 }}
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="revenue" 
                stroke="#10B981" 
                strokeWidth={2}
                name="Revenue"
                dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#10B981', strokeWidth: 2 }}
              />
              {showUnits && (
                <Line 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="units" 
                  stroke="#F59E0B" 
                  strokeWidth={2}
                  name="Units Sold"
                  dot={{ fill: '#F59E0B', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: '#F59E0B', strokeWidth: 2 }}
                />
              )}
            </>
          ) : (
            <>
              <Bar 
                yAxisId="left"
                dataKey="sales" 
                fill="#3B82F6" 
                name="Sales Count"
                radius={[2, 2, 0, 0]}
              />
              <Bar 
                yAxisId="right"
                dataKey="revenue" 
                fill="#10B981" 
                name="Revenue"
                radius={[2, 2, 0, 0]}
              />
              {showUnits && (
                <Bar 
                  yAxisId="left"
                  dataKey="units" 
                  fill="#F59E0B" 
                  name="Units Sold"
                  radius={[2, 2, 0, 0]}
                />
              )}
            </>
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  )
}
