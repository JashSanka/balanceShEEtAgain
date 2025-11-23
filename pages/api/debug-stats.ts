import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { prisma } from '../../lib/db'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const session = await getServerSession(req, res, authOptions)
    
    if (!session?.user?.email) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    // Get user from email
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Get all sales records for this user
    const allSales = await prisma.saleRecord.findMany({
      where: {
        userId: user.id
      },
      orderBy: {
        date: 'desc'
      },
      take: 10
    })

    // Get date range for last 30 days
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - 30)

    const recentSales = await prisma.saleRecord.findMany({
      where: {
        userId: user.id,
        date: {
          gte: startDate,
          lte: endDate
        }
      }
    })

    const response = {
      user: {
        id: user.id,
        email: user.email,
        name: user.name
      },
      totalSalesRecords: allSales.length,
      recentSalesCount: recentSales.length,
      dateRange: {
        start: startDate.toISOString(),
        end: endDate.toISOString()
      },
      sampleRecentSales: recentSales.slice(0, 5).map(sale => ({
        date: sale.date.toISOString(),
        revenue: sale.revenue,
        units: sale.unitsSold
      })),
      sampleAllSales: allSales.slice(0, 5).map(sale => ({
        date: sale.date.toISOString(),
        revenue: sale.revenue,
        units: sale.unitsSold
      }))
    }

    return res.status(200).json(response)

  } catch (error) {
    console.error('Debug stats error:', error)
    return res.status(500).json({ error: 'Internal server error', details: error })
  } finally {
    await prisma.$disconnect()
  }
}
