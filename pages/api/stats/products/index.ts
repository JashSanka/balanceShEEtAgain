import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../../auth/[...nextauth]'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const session = await getServerSession(req, res, authOptions)
    if (!session?.user?.email) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    const days = parseInt(req.query.days as string) || 30
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    // Get product statistics for the specific time range
    const productStats = await prisma.saleRecord.groupBy({
      by: ['productId'],
      where: {
        userId: user.id,
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      _sum: {
        unitsSold: true,
        revenue: true
      },
      _count: {
        id: true
      },
      _avg: {
        revenue: true
      }
    })

    // Get product details and calculate trends
    const enrichedStats = await Promise.all(
      productStats.map(async (stat) => {
        const product = await prisma.product.findUnique({
          where: { id: stat.productId }
        })

        if (!product) return null

        // Calculate trend (compare with previous period)
        const previousPeriodStart = new Date(startDate)
        previousPeriodStart.setDate(previousPeriodStart.getDate() - days)
        
        const previousStats = await prisma.saleRecord.aggregate({
          where: {
            userId: user.id,
            productId: stat.productId,
            date: {
              gte: previousPeriodStart,
              lt: startDate
            }
          },
          _sum: {
            revenue: true
          }
        })

        const currentRevenue = stat._sum?.revenue || 0
        const previousRevenue = previousStats._sum?.revenue || 0
        
        let trend: 'up' | 'down' | 'stable' = 'stable'
        let trendPercentage = 0

        if (previousRevenue > 0) {
          trendPercentage = ((currentRevenue - previousRevenue) / previousRevenue) * 100
          if (trendPercentage > 5) trend = 'up'
          else if (trendPercentage < -5) trend = 'down'
        } else if (currentRevenue > 0) {
          trend = 'up'
          trendPercentage = 100
        }

        return {
          productId: stat.productId,
          productName: product.name,
          totalSales: stat._count?.id || 0,
          totalRevenue: currentRevenue,
          totalUnits: stat._sum?.unitsSold || 0,
          averagePrice: stat._avg?.revenue || 0,
          salesCount: stat._count?.id || 0,
          trend,
          trendPercentage: Math.abs(trendPercentage)
        }
      })
    )

    // Filter out null results and sort by revenue
    const validStats = enrichedStats
      .filter(stat => stat !== null)
      .sort((a, b) => (b?.totalRevenue || 0) - (a?.totalRevenue || 0))

    // Debug logging for development
    if (process.env.NODE_ENV === 'development') {
      console.log('Product Stats API:', {
        timeRange: `${days} days`,
        dateRange: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`,
        productsFound: validStats.length,
        topProduct: validStats[0]?.productName || 'None'
      })
    }

    // Add cache headers for better performance
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300')
    
    res.status(200).json(validStats)

  } catch (error) {
    console.error('Product stats error:', error)
    res.status(500).json({ error: 'Internal server error' })
  } finally {
    await prisma.$disconnect()
  }
}
