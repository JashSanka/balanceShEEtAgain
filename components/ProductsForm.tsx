import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface SaleRow {
  id: string
  productName: string
  date: string
  unitsSold: number | ''
  revenue: number | ''
  expenditure: number | ''
  inventoryOnHand: number | ''
}

interface Product {
  id: string
  name: string
}

export default function ProductsForm() {
  const { data: session } = useSession()
  const [rows, setRows] = useState<SaleRow[]>([createEmptyRow()])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Load existing products for autocomplete
  useEffect(() => {
    if (session) {
      fetchProducts()
    }
  }, [session])

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products')
      if (response.ok) {
        const data = await response.json()
        setProducts(data)
      }
    } catch (error) {
      console.error('Failed to fetch products:', error)
    }
  }

  function createEmptyRow(): SaleRow {
    return {
      id: Math.random().toString(36).substr(2, 9),
      productName: '',
      date: new Date().toISOString().split('T')[0], // Today's date
      unitsSold: '',
      revenue: '',
      expenditure: '',
      inventoryOnHand: '',
    }
  }

  const addRow = () => {
    setRows([...rows, createEmptyRow()])
  }

  const removeRow = (id: string) => {
    if (rows.length > 1) {
      setRows(rows.filter(row => row.id !== id))
    }
  }

  const updateRow = (id: string, field: keyof SaleRow, value: string | number) => {
    setRows(rows.map(row => 
      row.id === id ? { ...row, [field]: value } : row
    ))
  }

  const saveRow = async (rowId: string) => {
    const row = rows.find(r => r.id === rowId)
    if (!row || !row.productName || !row.unitsSold || !row.revenue) {
      setMessage({ type: 'error', text: 'Please fill in product name, units sold, and revenue' })
      return
    }

    try {
      setLoading(true)
      const response = await fetch('/api/simple-sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sales: [{
            productName: row.productName,
            date: row.date,
            unitsSold: Number(row.unitsSold),
            revenue: Number(row.revenue),
            inventoryOnHand: row.inventoryOnHand ? Number(row.inventoryOnHand) : undefined,
          }]
        })
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Sale recorded successfully!' })
        await fetchProducts() // Refresh products list
        
        // Clear the row or create new one
        if (rows.length === 1) {
          setRows([createEmptyRow()])
        } else {
          removeRow(rowId)
        }
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Failed to save sale' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save sale' })
    } finally {
      setLoading(false)
    }
  }

  const saveAll = async () => {
    // Validate rows more thoroughly
    const validRows = rows.filter(row => {
      return row.productName && 
             row.productName.trim().length > 0 &&
             row.date &&
             row.unitsSold && 
             Number(row.unitsSold) > 0 &&
             row.revenue !== '' && 
             Number(row.revenue) >= 0
    })

    if (validRows.length === 0) {
      setMessage({ type: 'error', text: 'No valid rows to save. Please check that all required fields are filled correctly.' })
      return
    }

    // Additional validation for each row
    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i]
      
      if (!row.productName.trim()) {
        setMessage({ type: 'error', text: `Row ${i + 1}: Product name is required` })
        return
      }
      
      if (!row.date || isNaN(Date.parse(row.date))) {
        setMessage({ type: 'error', text: `Row ${i + 1}: Valid date is required` })
        return
      }
      
      if (!Number.isInteger(Number(row.unitsSold)) || Number(row.unitsSold) <= 0) {
        setMessage({ type: 'error', text: `Row ${i + 1}: Units sold must be a positive integer` })
        return
      }
      
      if (isNaN(Number(row.revenue)) || Number(row.revenue) < 0) {
        setMessage({ type: 'error', text: `Row ${i + 1}: Revenue must be a non-negative number` })
        return
      }
    }

    try {
      setLoading(true)
      
      const salesData = {
        sales: validRows.map(row => ({
          productName: row.productName,
          date: row.date,
          unitsSold: Number(row.unitsSold),
          revenue: Number(row.revenue),
          inventoryOnHand: row.inventoryOnHand ? Number(row.inventoryOnHand) : undefined,
        }))
      }
      
      console.log('Sending sales data:', salesData)
      
      console.log('About to send request to /api/simple-sales')
      
      const response = await fetch('/api/simple-sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(salesData)
      })
      
      console.log('Response status:', response.status)
      console.log('Response headers:', response.headers)

      if (response.ok) {
        const result = await response.json()
        setMessage({ 
          type: 'success', 
          text: `Successfully saved ${result.summary.totalSales} sales records!` 
        })
        await fetchProducts()
        setRows([createEmptyRow()])
      } else {
        const error = await response.json()
        console.error('Sales save error:', error)
        
        // Show detailed validation errors if available
        if (error.details && Array.isArray(error.details)) {
          const errorMessages = error.details.map((detail: any) => `${detail.field}: ${detail.message}`).join(', ')
          setMessage({ type: 'error', text: `Validation failed: ${errorMessages}` })
        } else {
          setMessage({ type: 'error', text: error.error || 'Failed to save sales' })
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save sales' })
    } finally {
      setLoading(false)
    }
  }

  // Clear message after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [message])

  if (!session) {
    return (
      <div className="card">
        <p className="text-gray-600">Please log in to record sales.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Record Sales</h2>
          <div className="flex space-x-2">
            <button
              onClick={addRow}
              className="btn-secondary text-sm"
              disabled={loading}
            >
              + Add Row
            </button>
            <button
              onClick={saveAll}
              className="btn-primary text-sm"
              disabled={loading || rows.length === 0}
            >
              {loading ? 'Saving...' : 'Save All'}
            </button>
          </div>
        </div>

        {message && (
          <div className={`p-3 rounded-lg mb-4 ${
            message.type === 'success' 
              ? 'bg-green-50 text-green-700 border border-green-200' 
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {message.text}
          </div>
        )}

        <div className="space-y-4">
          {rows.map((row, index) => (
            <div key={row.id} className="grid grid-cols-1 md:grid-cols-7 gap-3 p-4 bg-gray-50 rounded-lg">
              {/* Product Name with Autocomplete */}
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={row.productName}
                  onChange={(e) => updateRow(row.id, 'productName', e.target.value)}
                  list={`products-${row.id}`}
                  className="input-field text-sm"
                  placeholder="Enter product name"
                />
                <datalist id={`products-${row.id}`}>
                  {products.map(product => (
                    <option key={product.id} value={product.name} />
                  ))}
                </datalist>
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  value={row.date}
                  onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              {/* Units Sold */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Units Sold *
                </label>
                <input
                  type="number"
                  value={row.unitsSold}
                  onChange={(e) => updateRow(row.id, 'unitsSold', e.target.value ? Number(e.target.value) : '')}
                  className="input-field text-sm"
                  placeholder="0"
                  min="0"
                />
              </div>

              {/* Revenue */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Revenue *
                </label>
                <input
                  type="number"
                  value={row.revenue}
                  onChange={(e) => updateRow(row.id, 'revenue', e.target.value ? Number(e.target.value) : '')}
                  className="input-field text-sm"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                />
              </div>

              {/* Inventory */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Inventory
                </label>
                <input
                  type="number"
                  value={row.inventoryOnHand}
                  onChange={(e) => updateRow(row.id, 'inventoryOnHand', e.target.value ? Number(e.target.value) : '')}
                  className="input-field text-sm"
                  placeholder="0"
                  min="0"
                />
              </div>

              {/* Actions */}
              <div className="flex items-end space-x-2">
                <button
                  onClick={() => saveRow(row.id)}
                  className="btn-primary text-xs px-2 py-1"
                  disabled={loading}
                >
                  Save
                </button>
                {rows.length > 1 && (
                  <button
                    onClick={() => removeRow(row.id)}
                    className="text-red-600 hover:text-red-800 text-xs px-2 py-1"
                    disabled={loading}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 text-xs text-gray-500">
          * Required fields. Use autocomplete for existing products or enter new product names.
        </div>
      </div>
    </div>
  )
}
