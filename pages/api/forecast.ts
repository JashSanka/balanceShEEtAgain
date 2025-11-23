import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { generateForecast } from '../../lib/forecast'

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
  const { productId, method = 'formula', growth = '0.1', months = '6' } = req.query

  try {
    const forecast = await generateForecast(userId, {
      productId: productId as string | undefined,
      method: method as 'formula' | 'ma' | 'linear',
      growth: parseFloat(growth as string),
      months: parseInt(months as string, 10),
    })

    return res.status(200).json(forecast)

  } catch (error) {
    console.error('Forecast API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
