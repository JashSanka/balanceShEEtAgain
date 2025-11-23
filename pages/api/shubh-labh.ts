import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { prisma } from '../../lib/db'
import { generateForecast } from '../../lib/forecast'
import { generateInventoryAlerts } from '../../lib/alerts/inventory'

interface ChatMessage {
  message: string
  timestamp: Date
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).json({ error: `Method ${req.method} not allowed` })
  }

  const session = await getServerSession(req, res, authOptions)
  
  if (!session?.user?.id) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const userId = session.user.id
  const { message }: { message: string } = req.body

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required' })
  }

  try {
    const response = await generateShubhLabhResponse(userId, message.toLowerCase())
    
    return res.status(200).json({
      response,
      timestamp: new Date(),
    })

  } catch (error) {
    console.error('Shubh Labh API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Generate mock AI responses based on user queries
 * In production, this would integrate with a real LLM service
 */
async function generateShubhLabhResponse(userId: string, message: string): Promise<string> {
  // Top 5 products query
  if (message.includes('top 5') || message.includes('best selling') || message.includes('top products')) {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const topProducts = await prisma.saleRecord.groupBy({
      by: ['productId'],
      where: {
        userId,
        date: { gte: thirtyDaysAgo },
      },
      _sum: {
        revenue: true,
        unitsSold: true,
      },
      orderBy: {
        _sum: {
          revenue: 'desc',
        },
      },
      take: 5,
    })

    if (topProducts.length === 0) {
      return "You don't have any sales data in the last 30 days. Start recording your sales to get insights!"
    }

    const productDetails = await prisma.product.findMany({
      where: {
        id: { in: topProducts.map(p => p.productId) },
      },
    })

    const productMap = new Map(productDetails.map(p => [p.id, p]))
    
    let response = "📊 Here are your top 5 performing products in the last 30 days:\n\n"
    
    topProducts.forEach((product, index) => {
      const details = productMap.get(product.productId)
      const revenue = product._sum.revenue || 0
      const units = product._sum.unitsSold || 0
      
      response += `${index + 1}. ${details?.name || 'Unknown Product'}\n`
      response += `   Revenue: $${revenue.toFixed(2)} | Units sold: ${units}\n\n`
    })
    
    return response
  }

  // Forecast query
  if (message.includes('forecast') || message.includes('prediction') || message.includes('future sales')) {
    const forecast = await generateForecast(userId, { method: 'formula', months: 3 })
    
    return `🔮 Sales Forecast (Next 3 months):\n\n${forecast.explanation}\n\nPredicted Revenue: $${forecast.revenuePrediction}\nConfidence Range: ${forecast.confidenceInterval.lower} - ${forecast.confidenceInterval.upper} units\n\nThis forecast is based on your historical sales patterns. Keep monitoring your inventory levels!`
  }

  // Alerts query
  if (message.includes('alert') || message.includes('warning') || message.includes('inventory') || message.includes('problem')) {
    const alerts = await generateInventoryAlerts(userId)
    
    if (alerts.length === 0) {
      return "🟢 Great news! No inventory alerts at the moment. Your stock levels look healthy!"
    }
    
    const criticalAlerts = alerts.filter(a => a.type === 'critical')
    const warningAlerts = alerts.filter(a => a.type === 'warning')
    
    let response = `⚠️ You have ${alerts.length} active alert(s):\n\n`
    
    if (criticalAlerts.length > 0) {
      response += "🔴 CRITICAL ISSUES:\n"
      criticalAlerts.forEach(alert => {
        response += `• ${alert.message}\n`
      })
      response += "\n"
    }
    
    if (warningAlerts.length > 0) {
      response += "🟡 WARNINGS:\n"
      warningAlerts.forEach(alert => {
        response += `• ${alert.message}\n`
      })
    }
    
    response += "\nI recommend reviewing these items and adjusting your inventory or marketing strategies accordingly."
    
    return response
  }

  // General business advice
  if (message.includes('advice') || message.includes('help') || message.includes('improve') || message.includes('grow')) {
    const productCount = await prisma.product.count({ where: { userId, active: true } })
    const salesCount = await prisma.saleRecord.count({ where: { userId } })
    
    if (salesCount === 0) {
      return "🚀 Welcome to BalanceShEEt! Here's how to get started:\n\n1. Add your products using the Products Form\n2. Record daily sales to track performance\n3. Monitor inventory alerts to avoid stockouts\n4. Use forecasting to plan ahead\n\nStart by recording your first sale - I'll help you analyze the data!"
    }
    
    return `💡 Business Insights:\n\nYou have ${productCount} active products and ${salesCount} sales records. Here are some tips:\n\n• Monitor your top-performing products and consider expanding similar inventory\n• Keep an eye on slow-moving items - consider promotions or bundling\n• Use the forecasting feature to plan your inventory purchases\n• Set up regular inventory checks to avoid stockouts\n\nWould you like me to analyze your top products or check for any alerts?`
  }

  // Default responses
  const defaultResponses = [
    "I'm Shubh Labh, your business analytics assistant! 📈 I can help you with:\n\n• Top performing products analysis\n• Sales forecasting\n• Inventory alerts and warnings\n• Business growth advice\n\nTry asking: 'Show me my top 5 products' or 'Any inventory alerts?'",
    
    "💼 I'm here to help you make data-driven decisions! Ask me about your sales performance, inventory levels, or business forecasts.",
    
    "🎯 Let me analyze your business data! I can provide insights on your best products, predict future sales, and alert you to potential issues."
  ]
  
  return defaultResponses[Math.floor(Math.random() * defaultResponses.length)]
}
