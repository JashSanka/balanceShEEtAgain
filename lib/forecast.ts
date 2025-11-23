import { prisma } from './db'

export interface ForecastResult {
  predictedUnits: number
  revenuePrediction: number
  confidenceInterval: {
    lower: number
    upper: number
  }
  explanation: string
  method: string
}

/**
 * Generate sales forecast for a product or all products
 */
export async function generateForecast(
  userId: string,
  options: {
    productId?: string
    method?: 'formula' | 'ma' | 'linear'
    growth?: number
    months?: number
  } = {}
): Promise<ForecastResult> {
  const { productId, method = 'formula', growth = 0.1, months = 6 } = options
  
  // Get historical sales data
  const whereClause: any = { userId }
  if (productId) {
    whereClause.productId = productId
  }
  
  const salesRecords = await prisma.saleRecord.findMany({
    where: whereClause,
    orderBy: { date: 'desc' },
    take: 365, // Last year of data
    include: {
      product: true,
    },
  })
  
  if (salesRecords.length === 0) {
    return {
      predictedUnits: 0,
      revenuePrediction: 0,
      confidenceInterval: { lower: 0, upper: 0 },
      explanation: 'No historical data available for forecasting',
      method,
    }
  }
  
  // Group sales by month
  const monthlySales = new Map<string, { units: number; revenue: number }>()
  
  salesRecords.forEach(record => {
    const monthKey = record.date.toISOString().substring(0, 7) // YYYY-MM
    const existing = monthlySales.get(monthKey) || { units: 0, revenue: 0 }
    monthlySales.set(monthKey, {
      units: existing.units + record.unitsSold,
      revenue: existing.revenue + record.revenue,
    })
  })
  
  const monthlyData = Array.from(monthlySales.values()).reverse() // Oldest first
  
  if (monthlyData.length === 0) {
    return {
      predictedUnits: 0,
      revenuePrediction: 0,
      confidenceInterval: { lower: 0, upper: 0 },
      explanation: 'Insufficient data for forecasting',
      method,
    }
  }
  
  let predictedUnits: number
  let explanation: string
  
  switch (method) {
    case 'formula':
      const lastMonthUnits = monthlyData[monthlyData.length - 1]?.units || 0
      predictedUnits = lastMonthUnits * (1 + growth) * months
      explanation = `Formula method: Last month sales (${lastMonthUnits} units) × (1 + ${growth * 100}% growth) × ${months} months = ${Math.round(predictedUnits)} units`
      break
      
    case 'ma':
      const recentMonths = Math.min(3, monthlyData.length)
      const avgUnits = monthlyData
        .slice(-recentMonths)
        .reduce((sum, month) => sum + month.units, 0) / recentMonths
      predictedUnits = avgUnits * months
      explanation = `Moving Average method: Average of last ${recentMonths} months (${Math.round(avgUnits)} units/month) × ${months} months = ${Math.round(predictedUnits)} units`
      break
      
    case 'linear':
      predictedUnits = calculateLinearRegression(monthlyData, months)
      explanation = `Linear Regression method: Based on trend analysis of ${monthlyData.length} months of data, projected ${Math.round(predictedUnits)} units over ${months} months`
      break
      
    default:
      predictedUnits = 0
      explanation = 'Unknown forecasting method'
  }
  
  // Calculate average unit price for revenue prediction
  const totalRevenue = salesRecords.reduce((sum, record) => sum + record.revenue, 0)
  const totalUnits = salesRecords.reduce((sum, record) => sum + record.unitsSold, 0)
  const avgUnitPrice = totalUnits > 0 ? totalRevenue / totalUnits : 0
  
  const revenuePrediction = predictedUnits * avgUnitPrice
  
  // Calculate confidence interval (simplified approach using standard deviation)
  const monthlyUnits = monthlyData.map(m => m.units)
  const mean = monthlyUnits.reduce((sum, units) => sum + units, 0) / monthlyUnits.length
  const variance = monthlyUnits.reduce((sum, units) => sum + Math.pow(units - mean, 2), 0) / monthlyUnits.length
  const stdDev = Math.sqrt(variance)
  
  // 95% confidence interval (±1.96 standard deviations)
  const margin = 1.96 * stdDev * Math.sqrt(months)
  
  return {
    predictedUnits: Math.round(predictedUnits),
    revenuePrediction: Math.round(revenuePrediction * 100) / 100,
    confidenceInterval: {
      lower: Math.max(0, Math.round(predictedUnits - margin)),
      upper: Math.round(predictedUnits + margin),
    },
    explanation,
    method,
  }
}

/**
 * Simple linear regression for trend-based forecasting
 */
function calculateLinearRegression(monthlyData: { units: number; revenue: number }[], forecastMonths: number): number {
  const n = monthlyData.length
  if (n < 2) return monthlyData[0]?.units * forecastMonths || 0
  
  const x = Array.from({ length: n }, (_, i) => i + 1) // Month indices
  const y = monthlyData.map(m => m.units)
  
  const sumX = x.reduce((sum, xi) => sum + xi, 0)
  const sumY = y.reduce((sum, yi) => sum + yi, 0)
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0)
  const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0)
  
  // Calculate slope and intercept
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
  const intercept = (sumY - slope * sumX) / n
  
  // Predict for the next months
  let totalPredicted = 0
  for (let i = 1; i <= forecastMonths; i++) {
    const futureMonth = n + i
    const predicted = slope * futureMonth + intercept
    totalPredicted += Math.max(0, predicted) // Ensure non-negative
  }
  
  return totalPredicted
}
