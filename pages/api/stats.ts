import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { prisma } from '../../lib/db'

interface StatsDataPoint {
  date: string
  sales: number
  revenue: number
  units: number
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    return res.status(405).json({ error: `Method ${req.method} not allowed` })
  }

  const session = await getServerSession(req, res, authOptions)
  
  if (!session?.user?.email) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  try {
    // Get user from email
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    const { days = '30' } = req.query
    const daysNum = parseInt(days as string)
    
    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - daysNum)

    // Get sales records and group them (SQLite compatible)
    const salesRecords = await prisma.saleRecord.findMany({
      where: {
        userId: user.id,
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      orderBy: {
        date: 'asc'
      }
    })

    // Group by date in JavaScript (more reliable across databases)
    const salesDataMap = new Map<string, { sales: number; revenue: number; units: number }>()
    
    salesRecords.forEach(record => {
      const dateKey = record.date.toISOString().split('T')[0]
      const existing = salesDataMap.get(dateKey) || { sales: 0, revenue: 0, units: 0 }
      
      salesDataMap.set(dateKey, {
        sales: existing.sales + 1,
        revenue: existing.revenue + record.revenue,
        units: existing.units + record.unitsSold
      })
    })

    // Get overall totals
    const totals = await prisma.saleRecord.aggregate({
      where: {
        userId: user.id,
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      _sum: {
        revenue: true,
        unitsSold: true
      },
      _count: {
        id: true
      }
    })

    // The salesDataMap is already created above

    // Fill in missing dates with zero values
    const timeSeries: StatsDataPoint[] = []
    const currentDate = new Date(startDate)
    
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0]
      
      if (salesDataMap.has(dateStr)) {
        const data = salesDataMap.get(dateStr)!
        timeSeries.push({
          date: dateStr,
          sales: data.sales,
          revenue: data.revenue,
          units: data.units
        })
      } else {
        timeSeries.push({
          date: dateStr,
          sales: 0,
          revenue: 0,
          units: 0
        })
      }
      
      currentDate.setDate(currentDate.getDate() + 1)
    }

    // Return optimized response
    const response = {
      totalRevenue: totals._sum.revenue || 0,
      totalSales: totals._count.id || 0,
      totalUnits: totals._sum.unitsSold || 0,
      timeSeries: timeSeries
    }

    // Optional: Debug logging (remove in production)
    if (process.env.NODE_ENV === 'development') {
      console.log('Stats API Response:', {
        totalRecords: salesRecords.length,
        timeSeriesLength: timeSeries.length,
        dateRange: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`
      })
    }

    // Add cache headers for better performance
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300')
    
    return res.status(200).json(response)

  } catch (error) {
    console.error('Stats API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  } finally {
    await prisma.$disconnect()
  }
}
