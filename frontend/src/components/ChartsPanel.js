import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';

export default function ChartsPanel({ products }) {
  // Check if products array is empty
  if (!products || products.length === 0) {
    return (
      <div className="space-y-6" data-testid="charts-panel">
        {/* Summary Cards - All Zero */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="text-xs text-gray-600 mb-1">Total Revenue</div>
            <div className="text-2xl font-bold text-blue-600" data-testid="total-revenue">
              $0
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="text-xs text-gray-600 mb-1">Total Cost</div>
            <div className="text-2xl font-bold text-gray-900" data-testid="total-cost">
              $0
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="text-xs text-gray-600 mb-1">Total Profit</div>
            <div className="text-2xl font-bold text-green-600" data-testid="total-profit">
              $0
            </div>
          </div>
        </div>

        {/* Empty State */}
        <div className="bg-white rounded-2xl p-12 border border-gray-200 text-center">
          <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900 mb-2">No Data Available</h3>
          <p className="text-gray-600">
            Add products to see revenue analysis and sales forecasts
          </p>
        </div>
      </div>
    );
  }

  // Prepare data for charts
  const revenueData = products.map((p) => ({
    name: p.name,
    revenue: p.revenue,
    cost: p.cost,
    profit: p.revenue - p.cost
  }));

  const salesData = products.map((p) => ({
    name: p.name,
    actual: p.units_sold,
    forecast: Math.round(p.units_sold * (1 + p.growth_rate))
  }));

  const totalRevenue = products.reduce((sum, p) => sum + p.revenue, 0);
  const totalCost = products.reduce((sum, p) => sum + p.cost, 0);
  const totalProfit = totalRevenue - totalCost;

  return (
    <div className="space-y-6" data-testid="charts-panel">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="text-xs text-gray-600 mb-1">Total Revenue</div>
          <div className="text-2xl font-bold text-blue-600" data-testid="total-revenue">
            ${totalRevenue.toLocaleString()}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="text-xs text-gray-600 mb-1">Total Cost</div>
          <div className="text-2xl font-bold text-gray-900" data-testid="total-cost">
            ${totalCost.toLocaleString()}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="text-xs text-gray-600 mb-1">Total Profit</div>
          <div
            className={`text-2xl font-bold ${
              totalProfit >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
            data-testid="total-profit"
          >
            ${totalProfit.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200" data-testid="revenue-chart">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Revenue Analysis</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={revenueData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
            <YAxis stroke="#6b7280" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px'
              }}
            />
            <Legend />
            <Bar dataKey="revenue" fill="#3b82f6" name="Revenue" />
            <Bar dataKey="cost" fill="#94a3b8" name="Cost" />
            <Bar dataKey="profit" fill="#10b981" name="Profit" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Sales Forecast Chart */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200" data-testid="sales-chart">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Sales Forecast</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={salesData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
            <YAxis stroke="#6b7280" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px'
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="actual"
              stroke="#3b82f6"
              strokeWidth={2}
              name="Actual Sales"
            />
            <Line
              type="monotone"
              dataKey="forecast"
              stroke="#8b5cf6"
              strokeWidth={2}
              strokeDasharray="5 5"
              name="Forecast"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}