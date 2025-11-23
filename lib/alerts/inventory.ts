import { prisma } from '../db'

export interface Alert {
  id: string
  type: 'critical' | 'warning' | 'info' | 'success' | 'news'
  title: string
  message: string
  timestamp: Date
  productId?: string
}

/**
 * Generate inventory-based alerts for a specific user
 */
export async function generateInventoryAlerts(userId: string): Promise<Alert[]> {
  const alerts: Alert[] = []
  
  // Get all active products for the user
  const products = await prisma.product.findMany({
    where: {
      userId,
      active: true,
    },
    include: {
      saleRecords: {
        orderBy: { date: 'desc' },
        take: 100, // Last 100 sales records for analysis
      },
    },
  })

  if (products.length === 0) {
    return alerts
  }

  // Calculate inventory levels across all products for percentile analysis
  const inventoryLevels = products.map(p => p.inventoryOnHand).sort((a, b) => a - b)
  const p90Index = Math.floor(inventoryLevels.length * 0.9)
  const overstockThreshold = inventoryLevels[p90Index] || 100

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const sixtyDaysAgo = new Date()
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60)

  for (const product of products) {
    // Calculate average daily sales over last 30 days
    const recentSales = product.saleRecords.filter(
      sale => sale.date >= thirtyDaysAgo
    )
    
    const totalUnitsLast30Days = recentSales.reduce(
      (sum, sale) => sum + sale.unitsSold, 0
    )
    const avgDailySales = totalUnitsLast30Days / 30
    
    // Calculate days left in inventory
    const daysLeft = avgDailySales > 0 ? product.inventoryOnHand / avgDailySales : Infinity
    
    // Critical Alert: Low inventory (less than 10 days left)
    if (daysLeft < 10 && avgDailySales > 0) {
      alerts.push({
        id: `low-inventory-${product.id}`,
        type: 'critical',
        title: 'Low Inventory Alert',
        message: `${product.name} has only ${Math.ceil(daysLeft)} days of inventory left (${product.inventoryOnHand} units)`,
        timestamp: new Date(),
        productId: product.id,
      })
    }
    
    // Warning Alert: No sales in last 30 days
    const lastSaleDate = product.saleRecords[0]?.date
    if (!lastSaleDate || lastSaleDate < thirtyDaysAgo) {
      const daysSinceLastSale = lastSaleDate 
        ? Math.floor((new Date().getTime() - lastSaleDate.getTime()) / (1000 * 60 * 60 * 24))
        : 'unknown'
      
      alerts.push({
        id: `no-sales-${product.id}`,
        type: 'warning',
        title: 'No Recent Sales',
        message: `${product.name} hasn't sold in ${daysSinceLastSale === 'unknown' ? 'over 30' : daysSinceLastSale} days`,
        timestamp: new Date(),
        productId: product.id,
      })
    }
    
    // Warning Alert: Overstock (inventory above 90th percentile)
    if (product.inventoryOnHand > overstockThreshold && overstockThreshold > 0) {
      alerts.push({
        id: `overstock-${product.id}`,
        type: 'warning',
        title: 'High Inventory Level',
        message: `${product.name} has ${product.inventoryOnHand} units, which is above normal levels`,
        timestamp: new Date(),
        productId: product.id,
      })
    }
    
    // Info Alert: High velocity growth
    const salesLast30Days = recentSales.reduce((sum, sale) => sum + sale.unitsSold, 0)
    const salesPrev30Days = product.saleRecords
      .filter(sale => sale.date >= sixtyDaysAgo && sale.date < thirtyDaysAgo)
      .reduce((sum, sale) => sum + sale.unitsSold, 0)
    
    if (salesPrev30Days > 0) {
      const growthRate = (salesLast30Days - salesPrev30Days) / salesPrev30Days
      
      if (growthRate > 0.5) { // 50% growth - excellent performance
        alerts.push({
          id: `high-velocity-${product.id}`,
          type: 'success',
          title: '🚀 Excellent Sales Growth',
          message: `${product.name} sales increased by ${Math.round(growthRate * 100)}% this month! Consider increasing inventory.`,
          timestamp: new Date(),
          productId: product.id,
        })
      } else if (growthRate > 0.2) { // 20% growth - good performance
        alerts.push({
          id: `good-growth-${product.id}`,
          type: 'success',
          title: '📈 Strong Sales Performance',
          message: `${product.name} sales increased by ${Math.round(growthRate * 100)}% this month`,
          timestamp: new Date(),
          productId: product.id,
        })
      }
    }
    
    // Success Alert: Consistent high performer (high sales volume)
    if (salesLast30Days > 20) { // More than 20 units sold in last 30 days
      alerts.push({
        id: `high-performer-${product.id}`,
        type: 'success',
        title: '⭐ Top Performer',
        message: `${product.name} sold ${salesLast30Days} units this month - one of your best sellers!`,
        timestamp: new Date(),
        productId: product.id,
      })
    }
    
    // Success Alert: Perfect inventory level (good balance)
    if (daysLeft >= 15 && daysLeft <= 45 && avgDailySales > 0) {
      alerts.push({
        id: `optimal-inventory-${product.id}`,
        type: 'success',
        title: '✅ Optimal Inventory Level',
        message: `${product.name} has perfect inventory balance with ${Math.ceil(daysLeft)} days of stock`,
        timestamp: new Date(),
        productId: product.id,
      })
    }
  }
  
  return alerts
}
