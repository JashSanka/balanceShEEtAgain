import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { prisma } from '../../lib/db'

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

  const userId = user.id
  const { format = 'csv', type = 'sales', start, end } = req.query

  try {
    let data: any[] = []
    let filename = ''

    // Build date filter
    const dateFilter: any = {}
    if (start) dateFilter.gte = new Date(start as string)
    if (end) dateFilter.lte = new Date(end as string)

    switch (type) {
      case 'sales':
        const salesRecords = await prisma.saleRecord.findMany({
          where: {
            userId,
            ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {}),
          },
          include: {
            product: {
              select: {
                name: true,
                sku: true,
                category: true,
              },
            },
          },
          orderBy: { date: 'desc' },
        })

        data = salesRecords.map(record => ({
          Date: record.date.toISOString().split('T')[0],
          'Product Name': record.product.name,
          SKU: record.product.sku || '',
          Category: record.product.category || '',
          'Units Sold': record.unitsSold,
          Revenue: record.revenue,
        }))
        filename = `sales_export_${new Date().toISOString().split('T')[0]}`
        break

      case 'products':
        const products = await prisma.product.findMany({
          where: { userId, active: true },
          include: {
            saleRecords: {
              select: {
                unitsSold: true,
                revenue: true,
              },
            },
          },
        })

        data = products.map(product => {
          const totalUnits = product.saleRecords.reduce((sum, sale) => sum + sale.unitsSold, 0)
          const totalRevenue = product.saleRecords.reduce((sum, sale) => sum + sale.revenue, 0)
          
          return {
            Name: product.name,
            SKU: product.sku || '',
            Category: product.category || '',
            'Inventory On Hand': product.inventoryOnHand,
            Cost: product.cost || 0,
            Price: product.price || 0,
            'Total Units Sold': totalUnits,
            'Total Revenue': totalRevenue,
            'Created Date': product.createdAt.toISOString().split('T')[0],
          }
        })
        filename = `products_export_${new Date().toISOString().split('T')[0]}`
        break

      default:
        return res.status(400).json({ error: 'Invalid export type' })
    }

    if (data.length === 0) {
      return res.status(404).json({ error: 'No data found for export' })
    }

    // Set response headers based on format
    switch (format) {
      case 'csv':
        res.setHeader('Content-Type', 'text/csv')
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`)
        
        // Convert to CSV
        const headers = Object.keys(data[0]).join(',')
        const rows = data.map(row => 
          Object.values(row).map(value => 
            typeof value === 'string' && value.includes(',') 
              ? `"${value}"` 
              : value
          ).join(',')
        )
        
        return res.status(200).send([headers, ...rows].join('\n'))

      case 'json':
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`)
        
        return res.status(200).json(data)

      default:
        return res.status(400).json({ error: 'Unsupported export format' })
    }

  } catch (error) {
    console.error('Export API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
