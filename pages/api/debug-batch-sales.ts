import { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log('=== DEBUG BATCH SALES API ===')
  console.log('Method:', req.method)
  console.log('Body:', JSON.stringify(req.body, null, 2))
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    console.log('Starting basic validation...')
    
    // Basic validation without importing validators
    if (!req.body) {
      return res.status(400).json({ error: 'No body provided' })
    }
    
    if (!req.body.sales) {
      return res.status(400).json({ error: 'No sales array provided' })
    }
    
    if (!Array.isArray(req.body.sales)) {
      return res.status(400).json({ error: 'Sales must be an array' })
    }
    
    if (req.body.sales.length === 0) {
      return res.status(400).json({ error: 'Sales array is empty' })
    }
    
    // Check each sale record
    for (let i = 0; i < req.body.sales.length; i++) {
      const sale = req.body.sales[i]
      console.log(`Checking sale ${i}:`, sale)
      
      if (!sale.productName) {
        return res.status(400).json({ error: `Sale ${i}: productName is required` })
      }
      
      if (!sale.date) {
        return res.status(400).json({ error: `Sale ${i}: date is required` })
      }
      
      if (!sale.unitsSold || sale.unitsSold <= 0) {
        return res.status(400).json({ error: `Sale ${i}: unitsSold must be positive` })
      }
      
      if (sale.revenue === undefined || sale.revenue < 0) {
        return res.status(400).json({ error: `Sale ${i}: revenue must be non-negative` })
      }
    }
    
    console.log('Basic validation passed!')
    return res.status(200).json({ 
      message: 'Debug: Basic validation successful!',
      receivedData: req.body 
    })
    
  } catch (error) {
    console.error('Debug API error:', error)
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : String(error)
    })
  }
}
