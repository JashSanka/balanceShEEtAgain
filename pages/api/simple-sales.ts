import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { prisma } from '../../lib/db'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log('=== SIMPLE SALES API ===')
  console.log('Method:', req.method)
  console.log('Body:', JSON.stringify(req.body, null, 2))
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const session = await getServerSession(req, res, authOptions)
    console.log('Session:', session?.user?.email)
    
    if (!session?.user?.email) {
      console.log('No session or email')
      return res.status(401).json({ error: 'Unauthorized' })
    }

    // Get user from email
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })
    console.log('Found user:', user?.id)

    if (!user) {
      console.log('User not found')
      return res.status(404).json({ error: 'User not found' })
    }

    const { sales } = req.body
    console.log('Processing sales:', sales?.length, 'records')

    if (!sales || !Array.isArray(sales) || sales.length === 0) {
      return res.status(400).json({ error: 'No sales data provided' })
    }

    // Simple validation and processing
    const results = []
    
    for (const sale of sales) {
      console.log('Processing sale:', sale)
      
      // Basic validation
      if (!sale.productName || !sale.date || !sale.unitsSold || sale.revenue === undefined) {
        return res.status(400).json({ 
          error: 'Missing required fields: productName, date, unitsSold, revenue' 
        })
      }

      // Find or create product
      let product = await prisma.product.findFirst({
        where: {
          userId: user.id,
          name: sale.productName,
          active: true,
        },
      })

      if (!product) {
        console.log('Creating new product:', sale.productName)
        product = await prisma.product.create({
          data: {
            userId: user.id,
            name: sale.productName,
            inventoryOnHand: sale.inventoryOnHand || 0,
            active: true,
          },
        })
      }

      // Create sale record
      console.log('Creating sale record for product:', product.id)
      const saleRecord = await prisma.saleRecord.create({
        data: {
          userId: user.id,
          productId: product.id,
          date: new Date(sale.date),
          unitsSold: Number(sale.unitsSold),
          revenue: Number(sale.revenue),
        },
      })

      results.push({
        productId: product.id,
        productName: sale.productName,
        saleId: saleRecord.id,
        success: true,
      })
    }

    console.log('Successfully processed', results.length, 'sales')
    return res.status(201).json({
      message: 'Sales processed successfully',
      results,
      summary: {
        totalSales: results.length,
        totalRevenue: sales.reduce((sum: number, sale: any) => sum + Number(sale.revenue), 0),
        totalUnits: sales.reduce((sum: number, sale: any) => sum + Number(sale.unitsSold), 0),
      },
    })

  } catch (error) {
    console.error('Simple sales API error:', error)
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : String(error)
    })
  } finally {
    await prisma.$disconnect()
  }
}
