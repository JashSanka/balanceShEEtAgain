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
  const { id } = req.query

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Invalid product ID' })
  }

  try {
    switch (req.method) {
      case 'GET':
        const product = await prisma.product.findFirst({
          where: {
            id: id as string,
            userId,
          },
          include: {
            saleRecords: {
              orderBy: { date: 'desc' },
              take: 10, // Recent sales
            },
          },
        })

        if (!product) {
          return res.status(404).json({ error: 'Product not found' })
        }

        return res.status(200).json(product)

      case 'PUT':
        console.log('Updating product with data:', req.body)
        const errors = validateProduct(req.body)
        
        if (errors.length > 0) {
          console.log('Product validation errors:', errors)
        }
        
        throwIfInvalid(errors)

        const updatedProduct = await prisma.product.updateMany({
          where: {
            id: id as string,
            userId,
          },
          data: {
            name: req.body.name,
            sku: req.body.sku || null,
            category: req.body.category || null,
            inventoryOnHand: req.body.inventoryOnHand,
            cost: req.body.cost || null,
            price: req.body.price || null,
            active: Boolean(req.body.active),
          },
        })

        if (updatedProduct.count === 0) {
          return res.status(404).json({ error: 'Product not found' })
        }

        // Return the updated product
        const refreshedProduct = await prisma.product.findUnique({
          where: { id: id as string },
        })

        return res.status(200).json(refreshedProduct)

      case 'DELETE':
        // Soft delete by setting active to false
        const deletedProduct = await prisma.product.updateMany({
          where: {
            id: id as string,
            userId,
          },
          data: {
            active: false,
          },
        })

        if (deletedProduct.count === 0) {
          return res.status(404).json({ error: 'Product not found' })
        }

        return res.status(200).json({ message: 'Product deleted successfully' })

      default:
        res.setHeader('Allow', ['GET', 'PUT', 'DELETE'])
        return res.status(405).json({ error: `Method ${req.method} not allowed` })
    }
  } catch (error) {
    console.error('Product API error:', error)
    
    if (error instanceof ValidationException) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors })
    }
    
    return res.status(500).json({ error: 'Internal server error' })
  }
}
