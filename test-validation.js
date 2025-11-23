// Simple test for validation functions
const { validateBatchSales, validateBatchSaleRecord } = require('./lib/validators.ts')

const testData = {
  sales: [{
    productName: "Test Product",
    date: "2025-11-22",
    unitsSold: 1,
    revenue: 10,
    inventoryOnHand: 5
  }]
}

console.log('Testing validation with:', JSON.stringify(testData, null, 2))

try {
  const errors = validateBatchSales(testData)
  console.log('Validation errors:', errors)
  
  if (errors.length === 0) {
    console.log('✅ Validation passed!')
  } else {
    console.log('❌ Validation failed:', errors)
  }
} catch (error) {
  console.error('❌ Validation threw error:', error)
}
