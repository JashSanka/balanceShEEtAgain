import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { prisma } from '../../../lib/db'
import { validateProduct, throwIfInvalid, ValidationException } from '../../../lib/validators'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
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
    switch (req.method) {
      case 'GET':
        const { active = 'true', search, category } = req.query
        
        const whereClause: any = {
          userId,
          ...(active === 'true' ? { active: true } : {}),
          ...(search ? {
            OR: [
              { name: { contains: search as string, mode: 'insensitive' } },
              { sku: { contains: search as string, mode: 'insensitive' } },
            ]
          } : {}),
          ...(category ? { category: category as string } : {}),
        }

        const products = await prisma.product.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          include: {
            saleRecords: {
              orderBy: { date: 'desc' },
              take: 1, // Last sale for each product
            },
          },
        })

        // Add computed fields
        const productsWithStats = products.map(product => ({
          ...product,
          lastSaleDate: product.saleRecords[0]?.date || null,
          totalSales: product.saleRecords.length,
        }))

        return res.status(200).json(productsWithStats)

      case 'POST':
        console.log('Creating product with data:', req.body)
        const errors = validateProduct(req.body)
        
        if (errors.length > 0) {
          console.log('Validation errors:', errors)
        }
        
        throwIfInvalid(errors)

        const newProduct = await prisma.product.create({
          data: {
            userId,
            name: req.body.name,
            sku: req.body.sku || null,
            category: req.body.category || null,
            inventoryOnHand: req.body.inventoryOnHand || 0,
            cost: req.body.cost || null,
            price: req.body.price || null,
            active: req.body.active !== false,
          },
        })

        return res.status(201).json(newProduct)

      default:
        res.setHeader('Allow', ['GET', 'POST'])
        return res.status(405).json({ error: `Method ${req.method} not allowed` })
    }
  } catch (error) {
    console.error('Products API error:', error)
    
    if (error instanceof ValidationException) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors })
    }
    
    return res.status(500).json({ error: 'Internal server error' })
  }
}
