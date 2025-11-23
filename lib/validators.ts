/**
 * Validation utilities for API endpoints
 */

export interface ValidationError {
  field: string
  message: string
}

export class ValidationException extends Error {
  errors: ValidationError[]
  
  constructor(errors: ValidationError[]) {
    super('Validation failed')
    this.errors = errors
  }
}

export function validateEmail(email: string): ValidationError[] {
  const errors: ValidationError[] = []
  
  if (!email) {
    errors.push({ field: 'email', message: 'Email is required' })
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push({ field: 'email', message: 'Invalid email format' })
  }
  
  return errors
}

export function validatePassword(password: string): ValidationError[] {
  const errors: ValidationError[] = []
  
  if (!password) {
    errors.push({ field: 'password', message: 'Password is required' })
  } else if (password.length < 6) {
    errors.push({ field: 'password', message: 'Password must be at least 6 characters' })
  }
  
  return errors
}

export function validateProduct(data: any): ValidationError[] {
  const errors: ValidationError[] = []
  
  if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Product name is required' })
  }
  
  if (data.inventoryOnHand !== undefined && (!Number.isInteger(data.inventoryOnHand) || data.inventoryOnHand < 0)) {
    errors.push({ field: 'inventoryOnHand', message: 'Inventory must be a non-negative integer' })
  }
  
  if (data.cost !== undefined && (typeof data.cost !== 'number' || data.cost < 0)) {
    errors.push({ field: 'cost', message: 'Cost must be a non-negative number' })
  }
  
  if (data.price !== undefined && (typeof data.price !== 'number' || data.price < 0)) {
    errors.push({ field: 'price', message: 'Price must be a non-negative number' })
  }
  
  return errors
}

export function validateSaleRecord(data: any): ValidationError[] {
  const errors: ValidationError[] = []
  
  if (!data.productId || typeof data.productId !== 'string') {
    errors.push({ field: 'productId', message: 'Product ID is required' })
  }
  
  if (!data.date || isNaN(Date.parse(data.date))) {
    errors.push({ field: 'date', message: 'Valid date is required' })
  }
  
  if (!Number.isInteger(data.unitsSold) || data.unitsSold <= 0) {
    errors.push({ field: 'unitsSold', message: 'Units sold must be a positive integer' })
  }
  
  if (typeof data.revenue !== 'number' || data.revenue < 0) {
    errors.push({ field: 'revenue', message: 'Revenue must be a non-negative number' })
  }
  
  return errors
}

export function validateBatchSaleRecord(data: any): ValidationError[] {
  const errors: ValidationError[] = []
  
  // For batch sales, either productId or productName is required
  if (!data.productId && (!data.productName || typeof data.productName !== 'string' || data.productName.trim().length === 0)) {
    errors.push({ field: 'productName', message: 'Product name is required' })
  }
  
  if (!data.date || isNaN(Date.parse(data.date))) {
    errors.push({ field: 'date', message: 'Valid date is required' })
  }
  
  if (!Number.isInteger(data.unitsSold) || data.unitsSold <= 0) {
    errors.push({ field: 'unitsSold', message: 'Units sold must be a positive integer' })
  }
  
  if (typeof data.revenue !== 'number' || data.revenue < 0) {
    errors.push({ field: 'revenue', message: 'Revenue must be a non-negative number' })
  }
  
  return errors
}

export function validateBatchSales(data: any): ValidationError[] {
  const errors: ValidationError[] = []
  
  if (!Array.isArray(data.sales)) {
    errors.push({ field: 'sales', message: 'Sales must be an array' })
    return errors
  }
  
  data.sales.forEach((sale: any, index: number) => {
    const saleErrors = validateBatchSaleRecord(sale)
    saleErrors.forEach(error => {
      errors.push({
        field: `sales[${index}].${error.field}`,
        message: error.message
      })
    })
  })
  
  return errors
}

export function throwIfInvalid(errors: ValidationError[]) {
  if (errors.length > 0) {
    throw new ValidationException(errors)
  }
}
