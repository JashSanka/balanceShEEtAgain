import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { prisma } from '../../../lib/db'
import { validateBatchSales, throwIfInvalid, ValidationException } from '../../../lib/validators'

interface BatchSaleItem {
  productName: string
  productId?: string
  date: string
  unitsSold: number
  revenue: number
  inventoryOnHand?: number
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).json({ error: `Method ${req.method} not allowed` })
  }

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

  const userId = user.id

  try {
    console.log('Batch sales request body:', req.body)
    const errors = validateBatchSales(req.body)
    
    if (errors.length > 0) {
      console.log('Batch sales validation errors:', errors)
    }
    
    throwIfInvalid(errors)

    const { sales }: { sales: BatchSaleItem[] } = req.body
    const results = []
    const createdProducts = []
    const createdSales = []

    // Process each sale in a transaction
    await prisma.$transaction(async (tx) => {
      for (const sale of sales) {
        let productId = sale.productId

        // Create or find product if productId not provided
        if (!productId) {
          // Try to find existing product by name
          let product = await tx.product.findFirst({
            where: {
              userId,
              name: sale.productName,
              active: true,
            },
          })

          // Create new product if not found
          if (!product) {
            product = await tx.product.create({
              data: {
                userId,
                name: sale.productName,
                inventoryOnHand: sale.inventoryOnHand || 0,
                active: true,
              },
            })
            createdProducts.push(product)
          }

          productId = product.id
        }

        // Create sale record
        const saleRecord = await tx.saleRecord.create({
          data: {
            userId,
            productId,
            date: new Date(sale.date),
            unitsSold: sale.unitsSold,
            revenue: sale.revenue,
          },
        })
        createdSales.push(saleRecord)

        // Update inventory if provided
        if (sale.inventoryOnHand !== undefined) {
          await tx.product.update({
            where: { id: productId },
            data: { inventoryOnHand: sale.inventoryOnHand },
          })
        }

        results.push({
          productId,
          productName: sale.productName,
          saleId: saleRecord.id,
          success: true,
        })
      }
    })

    return res.status(201).json({
      message: 'Batch sales processed successfully',
      results,
      summary: {
        totalSales: createdSales.length,
        newProducts: createdProducts.length,
        totalRevenue: createdSales.reduce((sum, sale) => sum + sale.revenue, 0),
        totalUnits: createdSales.reduce((sum, sale) => sum + sale.unitsSold, 0),
      },
    })

  } catch (error) {
    console.error('Batch sales API error:', error)
    
    if (error instanceof ValidationException) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors })
    }
    
    return res.status(500).json({ error: 'Internal server error' })
  }
}
