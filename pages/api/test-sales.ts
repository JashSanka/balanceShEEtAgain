import { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log('Test sales endpoint hit!')
  console.log('Method:', req.method)
  console.log('Body:', req.body)
  console.log('Headers:', req.headers)
  
  if (req.method === 'POST') {
    return res.status(200).json({ 
      message: 'Test endpoint working!',
      receivedData: req.body 
    })
  }
  
  return res.status(405).json({ error: 'Method not allowed' })
}
