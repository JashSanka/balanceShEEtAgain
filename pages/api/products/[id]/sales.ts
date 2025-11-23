import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../../auth/[...nextauth]'
import { prisma } from '../../../../lib/db'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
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

  const { id } = req.query
  const userId = user.id

  try {
    // First verify the product belongs to the user
    const product = await prisma.product.findFirst({
      where: {
        id: id as string,
        userId,
      },
    })

    if (!product) {
      return res.status(404).json({ error: 'Product not found' })
    }

    // Get all sales records for this product
    const salesRecords = await prisma.saleRecord.findMany({
      where: {
        productId: id as string,
        userId,
      },
      orderBy: {
        date: 'desc'
      },
      select: {
        id: true,
        date: true,
        unitsSold: true,
        revenue: true,
        createdAt: true,
      }
    })

    return res.status(200).json(salesRecords)

  } catch (error) {
    console.error('Product sales API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  } finally {
    await prisma.$disconnect()
  }
}
