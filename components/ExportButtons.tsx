import { useState } from 'react'

interface ExportButtonsProps {
  isOpen: boolean
  onClose: () => void
}

export default function ExportButtons({ isOpen, onClose }: ExportButtonsProps) {
  const [loading, setLoading] = useState<string | null>(null)

  const handleExport = async (format: string) => {
    setLoading(format)
    try {
      const response = await fetch(`/api/export?format=${format}`)
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        
        // Set filename based on format
        const timestamp = new Date().toISOString().split('T')[0]
        const filename = `balancesheet_export_${timestamp}.${format === 'xlsx' ? 'xlsx' : format}`
        a.download = filename
        
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
        
        onClose()
      } else {
        alert('Export failed. Please try again.')
      }
    } catch (error) {
      alert('Export failed. Please try again.')
    } finally {
      setLoading(null)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Export Data</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-xl"
              disabled={loading !== null}
            >
              ×
            </button>
          </div>

          <p className="text-gray-600 mb-6">
            Choose a format to export your sales and product data:
          </p>

          <div className="space-y-3">
            <button
              onClick={() => handleExport('csv')}
              disabled={loading !== null}
              className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center space-x-3">
                <span className="text-2xl">📄</span>
                <div className="text-left">
                  <h3 className="font-medium text-gray-900">CSV Format</h3>
                  <p className="text-sm text-gray-600">Compatible with Excel, Google Sheets</p>
                </div>
              </div>
              {loading === 'csv' && (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
              )}
            </button>

            <button
              onClick={() => handleExport('xlsx')}
              disabled={loading !== null}
              className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center space-x-3">
                <span className="text-2xl">📊</span>
                <div className="text-left">
                  <h3 className="font-medium text-gray-900">Excel Format</h3>
                  <p className="text-sm text-gray-600">Native Excel file with formatting</p>
                </div>
              </div>
              {loading === 'xlsx' && (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
              )}
            </button>

            <button
              onClick={() => handleExport('json')}
              disabled={loading !== null}
              className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center space-x-3">
                <span className="text-2xl">🔧</span>
                <div className="text-left">
                  <h3 className="font-medium text-gray-900">JSON Format</h3>
                  <p className="text-sm text-gray-600">For developers and API integration</p>
                </div>
              </div>
              {loading === 'json' && (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
              )}
            </button>
          </div>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">📋 Export includes:</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• All your products and inventory data</li>
              <li>• Complete sales transaction history</li>
              <li>• Revenue and performance metrics</li>
              <li>• Timestamps and metadata</li>
            </ul>
          </div>

          <div className="mt-4 flex space-x-3">
            <button
              onClick={onClose}
              className="flex-1 btn-outline"
              disabled={loading !== null}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
