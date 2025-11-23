import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { generateInventoryAlerts } from '../../lib/alerts/inventory'
import { generateNewsAlerts } from '../../lib/alerts/news'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    return res.status(405).json({ error: `Method ${req.method} not allowed` })
  }

  const session = await getServerSession(req, res, authOptions)
  
  if (!session?.user?.id) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const userId = session.user.id

  try {
    // Generate inventory-based alerts
    const inventoryAlerts = await generateInventoryAlerts(userId)
    
    // Generate mock news alerts
    const newsAlerts = generateNewsAlerts()
    
    // Combine and sort by timestamp (newest first)
    const allAlerts = [...inventoryAlerts, ...newsAlerts]
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())

    return res.status(200).json(allAlerts)

  } catch (error) {
    console.error('Alerts API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
