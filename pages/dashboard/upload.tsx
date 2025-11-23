import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import Layout from '../../components/Layout'

interface UploadData {
  productName: string
  date: string
  unitsSold: number
  revenue: number
  expenditure?: number
  inventoryOnHand?: number
}

interface ParsedResult {
  data: UploadData[]
  errors: string[]
  preview: UploadData[]
}

export default function UploadData() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [parsedData, setParsedData] = useState<ParsedResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/login')
    }
  }, [session, status, router])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    const fileType = selectedFile.name.split('.').pop()?.toLowerCase()
    if (!['csv', 'xlsx', 'xls'].includes(fileType || '')) {
      setMessage({ type: 'error', text: 'Please select a CSV or Excel file' })
      return
    }

    setFile(selectedFile)
    parseFile(selectedFile)
  }

  const parseFile = async (file: File) => {
    setLoading(true)
    setParsedData(null)

    try {
      const fileType = file.name.split('.').pop()?.toLowerCase()
      let rawData: any[] = []

      if (fileType === 'csv') {
        // Parse CSV
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            rawData = results.data
            processData(rawData)
          },
          error: (error) => {
            setMessage({ type: 'error', text: `CSV parsing error: ${error.message}` })
            setLoading(false)
          }
        })
        return
      } else if (['xlsx', 'xls'].includes(fileType || '')) {
        // Parse Excel
        const arrayBuffer = await file.arrayBuffer()
        const workbook = XLSX.read(arrayBuffer, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        rawData = XLSX.utils.sheet_to_json(worksheet)
        processData(rawData)
      }
    } catch (error) {
      console.error('File parsing error:', error)
      setMessage({ 
        type: 'error', 
        text: `Failed to parse file: ${error instanceof Error ? error.message : 'Unknown error'}` 
      })
      setLoading(false)
    }
  }

  const processData = (rawData: any[]) => {
    const errors: string[] = []
    const validData: UploadData[] = []

    if (!Array.isArray(rawData) || rawData.length === 0) {
      setMessage({ type: 'error', text: 'No data found in file' })
      setLoading(false)
      return
    }

    rawData.forEach((row, index) => {
      try {
        const rowNum = index + 1

      // Map common column names
      const productName = row.productName || row['Product Name'] || row.product || row.name
      const date = row.date || row.Date || row.saleDate || row['Sale Date']
      const unitsSold = row.unitsSold || row['Units Sold'] || row.units || row.quantity
      const revenue = row.revenue || row.Revenue || row.sales || row.amount

      // Validate required fields
      if (!productName) {
        errors.push(`Row ${rowNum}: Missing product name`)
        return
      }

      if (!date) {
        errors.push(`Row ${rowNum}: Missing date`)
        return
      }

      if (!unitsSold || isNaN(Number(unitsSold))) {
        errors.push(`Row ${rowNum}: Invalid units sold`)
        return
      }

      if (!revenue || isNaN(Number(revenue))) {
        errors.push(`Row ${rowNum}: Invalid revenue`)
        return
      }

      // Parse optional fields
      const expenditure = row.expenditure || row.Expenditure || row.cost || row.expense
      const inventoryOnHand = row.inventoryOnHand || row['Inventory On Hand'] || row.inventory || row.stock

      validData.push({
        productName: String(productName).trim(),
        date: formatDate(date),
        unitsSold: Number(unitsSold),
        revenue: Number(revenue),
        expenditure: expenditure ? Number(expenditure) : undefined,
        inventoryOnHand: inventoryOnHand ? Number(inventoryOnHand) : undefined
      })
      } catch (rowError) {
        console.error(`Error processing row ${index + 1}:`, rowError)
        errors.push(`Row ${index + 1}: Error processing data - ${rowError instanceof Error ? rowError.message : 'Unknown error'}`)
      }
    })

    setParsedData({
      data: validData,
      errors,
      preview: validData.slice(0, 5) // Show first 5 rows as preview
    })
    setLoading(false)
  }

  const formatDate = (dateValue: any): string => {
    if (!dateValue) return new Date().toISOString().split('T')[0]
    
    // Handle Excel date numbers
    if (typeof dateValue === 'number') {
      const excelDate = new Date((dateValue - 25569) * 86400 * 1000)
      return excelDate.toISOString().split('T')[0]
    }
    
    // Handle string dates
    const date = new Date(dateValue)
    if (isNaN(date.getTime())) {
      return new Date().toISOString().split('T')[0]
    }
    
    return date.toISOString().split('T')[0]
  }

  const handleUpload = async () => {
    if (!parsedData?.data.length) return

    setUploading(true)
    try {
      const response = await fetch('/api/simple-sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sales: parsedData.data })
      })

      if (response.ok) {
        const result = await response.json()
        setMessage({
          type: 'success',
          text: `Successfully imported ${result.summary.totalSales} sales records!`
        })
        
        // Reset form
        setFile(null)
        setParsedData(null)
        const fileInput = document.getElementById('file-input') as HTMLInputElement
        if (fileInput) fileInput.value = ''
      } else {
        try {
          const error = await response.json()
          setMessage({ 
            type: 'error', 
            text: error.error || `Failed to import data (${response.status})` 
          })
        } catch {
          setMessage({ 
            type: 'error', 
            text: `Failed to import data (${response.status} ${response.statusText})` 
          })
        }
      }
    } catch (error) {
      console.error('Upload error:', error)
      setMessage({ 
        type: 'error', 
        text: `Failed to import data: ${error instanceof Error ? error.message : 'Network error'}` 
      })
    } finally {
      setUploading(false)
    }
  }

  // Clear message after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [message])

  if (status === 'loading') {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Layout>
    )
  }

  if (!session) return null

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Upload Data</h1>
          <p className="text-gray-600 mt-1">
            Import sales data from CSV or Excel files
          </p>
        </div>

        {/* Message */}
        {message && (
          <div className={`p-3 rounded-lg ${
            message.type === 'success' 
              ? 'bg-green-50 text-green-700 border border-green-200' 
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {message.text}
          </div>
        )}

        {/* Upload Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Select File</h2>
          
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <div className="text-gray-400 text-6xl mb-4">📄</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Choose a CSV or Excel file
            </h3>
            <p className="text-gray-600 mb-4">
              Supported formats: .csv, .xlsx, .xls
            </p>
            
            <input
              id="file-input"
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileSelect}
              className="hidden"
              disabled={loading || uploading}
            />
            
            <label
              htmlFor="file-input"
              className="btn-primary cursor-pointer inline-block"
            >
              {loading ? 'Processing...' : 'Select File'}
            </label>
            
            {file && (
              <p className="text-sm text-gray-600 mt-2">
                Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>
        </div>

        {/* File Format Guide */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">File Format Guide</h2>
          
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Required Columns:</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• <strong>Product Name</strong> - Name of the product</li>
                <li>• <strong>Date</strong> - Sale date (YYYY-MM-DD format preferred)</li>
                <li>• <strong>Units Sold</strong> - Number of units sold</li>
                <li>• <strong>Revenue</strong> - Total revenue from the sale</li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Optional Columns:</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• <strong>Expenditure</strong> - Cost associated with the sale</li>
                <li>• <strong>Inventory On Hand</strong> - Current inventory level</li>
              </ul>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">💡 Tips:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Column names are flexible (e.g., "Product Name", "productName", "product")</li>
                <li>• Dates can be in various formats - we'll try to parse them automatically</li>
                <li>• Make sure numeric values don't contain currency symbols</li>
                <li>• Empty rows will be skipped automatically</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Preview Section */}
        {parsedData && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">
                Data Preview ({parsedData.data.length} records)
              </h2>
              {parsedData.data.length > 0 && (
                <button
                  onClick={handleUpload}
                  className="btn-primary"
                  disabled={uploading}
                >
                  {uploading ? 'Importing...' : `Import ${parsedData.data.length} Records`}
                </button>
              )}
            </div>

            {/* Errors */}
            {parsedData.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <h3 className="font-medium text-red-900 mb-2">
                  Found {parsedData.errors.length} errors:
                </h3>
                <ul className="text-sm text-red-800 space-y-1 max-h-32 overflow-y-auto">
                  {parsedData.errors.slice(0, 10).map((error, index) => (
                    <li key={index}>• {error}</li>
                  ))}
                  {parsedData.errors.length > 10 && (
                    <li className="text-red-600">... and {parsedData.errors.length - 10} more</li>
                  )}
                </ul>
              </div>
            )}

            {/* Preview Table */}
            {parsedData.preview.length > 0 && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Product Name
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Date
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Units Sold
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Revenue
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Expenditure
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Inventory
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {parsedData.preview.map((row, index) => (
                      <tr key={index}>
                        <td className="px-4 py-2 text-sm text-gray-900">{row.productName}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{row.date}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{row.unitsSold}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">${row.revenue ? row.revenue.toFixed(2) : '0.00'}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {row.expenditure ? `$${row.expenditure.toFixed(2)}` : '-'}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {row.inventoryOnHand || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {parsedData.data.length > 5 && (
                  <p className="text-sm text-gray-600 mt-2 text-center">
                    Showing first 5 rows of {parsedData.data.length} total records
                  </p>
                )}
              </div>
            )}

            {parsedData.data.length === 0 && parsedData.errors.length > 0 && (
              <div className="text-center py-8">
                <div className="text-gray-400 text-6xl mb-4">⚠️</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No valid data found</h3>
                <p className="text-gray-600">
                  Please fix the errors above and try again.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Sample Template */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Sample Template</h2>
          <p className="text-gray-600 mb-4">
            Download a sample CSV template to get started:
          </p>
          
          <button
            onClick={() => {
              const csvContent = `Product Name,Date,Units Sold,Revenue,Expenditure,Inventory On Hand
Laptop Pro,2024-01-15,5,2500.00,1500.00,45
Wireless Mouse,2024-01-15,12,360.00,180.00,88
USB Cable,2024-01-16,8,80.00,32.00,150
Keyboard,2024-01-16,3,225.00,135.00,22`
              
              const blob = new Blob([csvContent], { type: 'text/csv' })
              const url = window.URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = 'sales_template.csv'
              a.click()
              window.URL.revokeObjectURL(url)
            }}
            className="btn-outline"
          >
            📥 Download Sample CSV
          </button>
        </div>
      </div>
    </Layout>
  )
}
