import { Alert } from './inventory'

/**
 * Generate mock news alerts for demonstration
 * In production, this would connect to real news APIs or market data
 */
export function generateNewsAlerts(): Alert[] {
  const alerts: Alert[] = []
  
  // Mock market alerts
  const marketAlerts = [
    {
      id: 'market-growth-1',
      type: 'success' as const,
      title: '📊 Market Growth Opportunity',
      message: 'Electronics category showing 15% growth this quarter - great time to expand inventory!',
      timestamp: new Date(),
    },
    {
      id: 'seasonal-boost-1',
      type: 'success' as const,
      title: '🌟 Seasonal Opportunity',
      message: 'Fitness products typically see 40% increased demand in January - prepare your inventory!',
      timestamp: new Date(),
    },
    {
      id: 'consumer-confidence-1',
      type: 'success' as const,
      title: '💪 Strong Consumer Confidence',
      message: 'Consumer spending up 8% this month - excellent conditions for retail growth',
      timestamp: new Date(),
    },
    {
      id: 'supply-chain-warning-1',
      type: 'warning' as const,
      title: '⚠️ Supply Chain Alert',
      message: 'Potential delays in electronics shipments due to global supply chain adjustments',
      timestamp: new Date(),
    },
    {
      id: 'market-trend-info-1',
      type: 'info' as const,
      title: 'ℹ️ Market Insight',
      message: 'Health and wellness products showing steady 12% growth trend this year',
      timestamp: new Date(),
    },
    {
      id: 'ecommerce-boom-1',
      type: 'success' as const,
      title: '🚀 E-commerce Boom',
      message: 'Online sales up 25% - perfect time to boost your digital presence!',
      timestamp: new Date(),
    },
  ]
  
  // Randomly select 0-2 alerts to show variety
  const selectedCount = Math.floor(Math.random() * 3)
  const shuffled = marketAlerts.sort(() => 0.5 - Math.random())
  
  return shuffled.slice(0, selectedCount)
}
