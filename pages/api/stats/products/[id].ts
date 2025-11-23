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

    const productId = req.query.id as string
    const days = parseInt(req.query.days as string) || 30
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    // Get product details
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        userId: user.id
      }
    })

    if (!product) {
      return res.status(404).json({ error: 'Product not found' })
    }

    // Get product statistics
    const stats = await prisma.saleRecord.aggregate({
      where: {
        userId: user.id,
        productId: productId,
        date: {
          gte: startDate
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

    // Get time series data
    const salesData = await prisma.saleRecord.findMany({
      where: {
        userId: user.id,
        productId: productId,
        date: {
          gte: startDate
        }
      },
      orderBy: {
        date: 'asc'
      }
    })

    // Group by date for time series
    const timeSeriesMap = new Map()
    
    salesData.forEach(sale => {
      const dateKey = sale.date.toISOString().split('T')[0]
      
      if (!timeSeriesMap.has(dateKey)) {
        timeSeriesMap.set(dateKey, {
          date: dateKey,
          sales: 0,
          revenue: 0,
          units: 0
        })
      }
      
      const dayData = timeSeriesMap.get(dateKey)
      dayData.sales += 1
      dayData.revenue += sale.revenue
      dayData.units += sale.unitsSold
    })

    // Fill in missing dates with zero values
    const timeSeries = []
    const currentDate = new Date(startDate)
    const endDate = new Date()

    while (currentDate <= endDate) {
      const dateKey = currentDate.toISOString().split('T')[0]
      
      if (timeSeriesMap.has(dateKey)) {
        timeSeries.push(timeSeriesMap.get(dateKey))
      } else {
        timeSeries.push({
          date: dateKey,
          sales: 0,
          revenue: 0,
          units: 0
        })
      }
      
      currentDate.setDate(currentDate.getDate() + 1)
    }

    const response = {
      productId: product.id,
      productName: product.name,
      totalRevenue: stats._sum?.revenue || 0,
      totalUnits: stats._sum?.unitsSold || 0,
      salesCount: stats._count?.id || 0,
      averagePrice: stats._avg?.revenue || 0,
      timeSeries: timeSeries
    }

    res.status(200).json(response)

  } catch (error) {
    console.error('Individual product stats error:', error)
    res.status(500).json({ error: 'Internal server error' })
  } finally {
    await prisma.$disconnect()
  }
}
