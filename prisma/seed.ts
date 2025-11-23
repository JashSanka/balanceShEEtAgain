import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting seed...')

  // Create demo user
  const hashedPassword = await bcrypt.hash('demo1234', 12)
  
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@balancesheet.local' },
    update: {},
    create: {
      email: 'demo@balancesheet.local',
      name: 'Demo User',
      hashedPassword,
      currency: 'USD',
    },
  })

  console.log('✅ Created demo user:', demoUser.email)

  // Create demo products with varied inventory levels
  const products = [
    { name: 'Wireless Headphones', category: 'Electronics', inventoryOnHand: 5, cost: 50, price: 99.99 },
    { name: 'Coffee Beans (1kg)', category: 'Food', inventoryOnHand: 150, cost: 8, price: 24.99 },
    { name: 'Yoga Mat', category: 'Fitness', inventoryOnHand: 25, cost: 15, price: 39.99 },
    { name: 'Notebook Set', category: 'Stationery', inventoryOnHand: 3, cost: 5, price: 19.99 }, // Low inventory
    { name: 'Water Bottle', category: 'Lifestyle', inventoryOnHand: 200, cost: 3, price: 14.99 }, // Overstock
    { name: 'Phone Case', category: 'Electronics', inventoryOnHand: 45, cost: 7, price: 29.99 },
    { name: 'Desk Lamp', category: 'Home', inventoryOnHand: 12, cost: 25, price: 79.99 },
    { name: 'Protein Powder', category: 'Health', inventoryOnHand: 8, cost: 20, price: 49.99 },
  ]

  const createdProducts = []
  for (const productData of products) {
    const product = await prisma.product.create({
      data: {
        ...productData,
        userId: demoUser.id,
        sku: `SKU-${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
      },
    })
    createdProducts.push(product)
  }

  console.log('✅ Created products:', createdProducts.length)

  // Generate 3 months of daily sales data
  const startDate = new Date()
  startDate.setMonth(startDate.getMonth() - 3)
  
  const salesRecords = []
  
  for (let i = 0; i < 90; i++) {
    const currentDate = new Date(startDate)
    currentDate.setDate(startDate.getDate() + i)
    
    // Generate sales for random products each day
    const dailyProductCount = Math.floor(Math.random() * 4) + 1 // 1-4 products per day
    const shuffledProducts = [...createdProducts].sort(() => 0.5 - Math.random())
    
    for (let j = 0; j < dailyProductCount; j++) {
      const product = shuffledProducts[j]
      if (!product) continue
      
      // Generate realistic sales patterns
      let unitsSold = 0
      let salesProbability = 0.7 // 70% chance of sales on any given day
      
      // Higher sales for certain categories
      if (product.category === 'Food' || product.category === 'Electronics') {
        salesProbability = 0.85
      }
      
      // Create some products with no recent sales (for alerts)
      if (product.name === 'Notebook Set' && i > 60) {
        salesProbability = 0.1 // Very low sales in last 30 days
      }
      
      if (Math.random() < salesProbability) {
        // Generate units sold based on product type
        if (product.category === 'Food') {
          unitsSold = Math.floor(Math.random() * 8) + 1 // 1-8 units
        } else if (product.category === 'Electronics') {
          unitsSold = Math.floor(Math.random() * 3) + 1 // 1-3 units
        } else {
          unitsSold = Math.floor(Math.random() * 5) + 1 // 1-5 units
        }
        
        const revenue = unitsSold * (product.price || 0)
        
        salesRecords.push({
          productId: product.id,
          userId: demoUser.id,
          date: currentDate,
          unitsSold,
          revenue,
        })
      }
    }
  }
  
  // Batch insert sales records
  await prisma.saleRecord.createMany({
    data: salesRecords,
  })

  console.log('✅ Created sale records:', salesRecords.length)

  // Create a sample upload record
  await prisma.upload.create({
    data: {
      userId: demoUser.id,
      fileName: 'sample_sales_data.csv',
      rowCount: salesRecords.length,
    },
  })

  console.log('✅ Created sample upload record')
  console.log('🎉 Seed completed successfully!')
  console.log('\n📋 Demo credentials:')
  console.log('Email: demo@balancesheet.local')
  console.log('Password: demo1234')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
