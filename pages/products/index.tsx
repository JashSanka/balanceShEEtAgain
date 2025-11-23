import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import useSWR, { mutate } from 'swr'
import Layout from '../../components/Layout'

const fetcher = (url: string) => fetch(url).then(res => res.json())

interface Product {
  id: string
  name: string
  description: string | null
  price: number
  inventoryOnHand: number
  active: boolean
  createdAt: string
  updatedAt: string
}

export default function Products() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [selectedProductForSales, setSelectedProductForSales] = useState<Product | null>(null)
  const [isSalesModalOpen, setIsSalesModalOpen] = useState(false)

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/login')
    }
  }, [session, status, router])

  // Fetch products
  const { data: products, error, mutate } = useSWR(
    session ? '/api/products' : null,
    fetcher
  )

  // Filter products
  const filteredProducts = products?.filter((product: Product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = showInactive || product.active
    return matchesSearch && matchesStatus
  }) || []

  const openModal = (product?: Product) => {
    setEditingProduct(product || {
      id: '',
      name: '',
      description: '',
      price: 0,
      inventoryOnHand: 0,
      active: true,
      createdAt: '',
      updatedAt: ''
    })
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setEditingProduct(null)
    setIsModalOpen(false)
  }

  const handleSave = async (productData: Partial<Product>) => {
    setLoading(true)
    try {
      const isEditing = editingProduct?.id
      
      console.log('Saving product data:', productData)

      const response = await fetch(
        isEditing ? `/api/products/${editingProduct.id}` : '/api/products',
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productData)
        }
      )
      
      console.log('Response status:', response.status)

      if (response.ok) {
        setMessage({
          type: 'success',
          text: `Product ${isEditing ? 'updated' : 'created'} successfully!`
        })
        mutate() // Refresh the products list
        closeModal()
      } else {
        const error = await response.json()
        console.error('Product save error:', error)
        
        // Show detailed validation errors if available
        if (error.details && Array.isArray(error.details)) {
          const errorMessages = error.details.map((detail: any) => `${detail.field}: ${detail.message}`).join(', ')
          setMessage({ type: 'error', text: `Validation failed: ${errorMessages}` })
        } else {
          setMessage({ type: 'error', text: error.error || 'Failed to save product' })
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save product' })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return

    setLoading(true)
    try {
      const response = await fetch(`/api/products/${productId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Product deleted successfully!' })
        mutate()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Failed to delete product' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete product' })
    } finally {
      setLoading(false)
    }
  }

  const toggleActive = async (product: Product) => {
    // Only send the fields needed for update to avoid validation issues
    const updateData = {
      id: product.id,
      name: product.name,
      description: product.description || '',
      price: product.price || 0,
      inventoryOnHand: product.inventoryOnHand || 0,
      active: !product.active
    }
    await handleSave(updateData)
  }

  const openSalesModal = (product: Product) => {
    setSelectedProductForSales(product)
    setIsSalesModalOpen(true)
  }

  const closeSalesModal = () => {
    setSelectedProductForSales(null)
    setIsSalesModalOpen(false)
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Products</h1>
            <p className="text-gray-600 mt-1">
              Manage your product catalog and inventory
            </p>
          </div>
          <button
            onClick={() => openModal()}
            className="btn-primary"
            disabled={loading}
          >
            + Add Product
          </button>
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

        {/* Filters */}
        <div className="card">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="showInactive"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="rounded border-gray-300 text-primary focus:ring-primary"
              />
              <label htmlFor="showInactive" className="text-sm text-gray-700">
                Show inactive products
              </label>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product: Product) => (
            <div key={product.id} className="card">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{product.name}</h3>
                  {product.description && (
                    <p className="text-sm text-gray-600 mt-1">{product.description}</p>
                  )}
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => openModal(product)}
                    className="text-gray-400 hover:text-primary text-sm"
                    disabled={loading}
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="text-gray-400 hover:text-red-600 text-sm"
                    disabled={loading}
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Price:</span>
                  <span className="font-medium">${product.price ? product.price.toFixed(2) : '0.00'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Inventory:</span>
                  <span className={`font-medium ${
                    product.inventoryOnHand < 10 ? 'text-red-600' : 
                    product.inventoryOnHand > 1000 ? 'text-orange-600' : 'text-green-600'
                  }`}>
                    {product.inventoryOnHand} units
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Status:</span>
                  <button
                    onClick={() => toggleActive(product)}
                    className={`text-xs px-2 py-1 rounded-full ${
                      product.active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}
                    disabled={loading}
                  >
                    {product.active ? 'Active' : 'Inactive'}
                  </button>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <button
                    onClick={() => openSalesModal(product)}
                    className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-medium py-2 px-3 rounded-lg transition-colors"
                  >
                    📊 View Sales & Revenue
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="card text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📦</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding your first product.'}
            </p>
            {!searchTerm && (
              <button
                onClick={() => openModal()}
                className="btn-primary"
              >
                Add Your First Product
              </button>
            )}
          </div>
        )}

        {/* Product Modal */}
        {isModalOpen && (
          <ProductModal
            product={editingProduct}
            onSave={handleSave}
            onClose={closeModal}
            loading={loading}
          />
        )}

        {isSalesModalOpen && selectedProductForSales && (
          <ProductSalesModal
            product={selectedProductForSales}
            onClose={closeSalesModal}
          />
        )}
      </div>
    </Layout>
  )
}

// Product Modal Component
interface ProductModalProps {
  product: Product | null
  onSave: (product: Partial<Product>) => void
  onClose: () => void
  loading: boolean
}

function ProductModal({ product, onSave, onClose, loading }: ProductModalProps) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price || 0,
    inventoryOnHand: product?.inventoryOnHand || 0,
    active: product?.active ?? true
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Basic client-side validation
    if (!formData.name.trim()) {
      alert('Product name is required')
      return
    }
    
    if (formData.price < 0) {
      alert('Price cannot be negative')
      return
    }
    
    if (formData.inventoryOnHand < 0) {
      alert('Inventory cannot be negative')
      return
    }
    
    onSave(formData)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : 
              type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">
              {product?.id ? 'Edit Product' : 'Add New Product'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-xl"
              disabled={loading}
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="input-field"
                placeholder="Enter product name"
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="input-field"
                placeholder="Enter product description"
                rows={3}
                disabled={loading}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price *
                </label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Inventory
                </label>
                <input
                  type="number"
                  name="inventoryOnHand"
                  value={formData.inventoryOnHand}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="0"
                  min="0"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                name="active"
                id="active"
                checked={formData.active}
                onChange={handleChange}
                className="rounded border-gray-300 text-primary focus:ring-primary"
                disabled={loading}
              />
              <label htmlFor="active" className="ml-2 text-sm text-gray-700">
                Active product
              </label>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 btn-outline"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 btn-primary"
                disabled={loading}
              >
                {loading ? 'Saving...' : product?.id ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// Product Sales Modal Component
interface ProductSalesModalProps {
  product: Product
  onClose: () => void
}

function ProductSalesModal({ product, onClose }: ProductSalesModalProps) {
  const { data: salesData, error } = useSWR(
    `/api/products/${product.id}/sales`,
    fetcher
  )

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  // Calculate totals
  const totalRevenue = salesData?.reduce((sum: number, sale: any) => sum + sale.revenue, 0) || 0
  const totalUnits = salesData?.reduce((sum: number, sale: any) => sum + sale.unitsSold, 0) || 0
  const averagePrice = totalUnits > 0 ? totalRevenue / totalUnits : 0

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Sales & Revenue</h2>
            <p className="text-gray-600 text-sm mt-1">{product.name}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {error ? (
            <div className="text-center py-8">
              <div className="text-red-500 text-4xl mb-4">⚠️</div>
              <p className="text-red-600">Failed to load sales data</p>
            </div>
          ) : !salesData ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading sales data...</p>
            </div>
          ) : salesData.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-400 text-4xl mb-4">📊</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Sales Data</h3>
              <p className="text-gray-600">This product hasn't had any sales yet.</p>
            </div>
          ) : (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="text-green-600 text-sm font-medium">Total Revenue</div>
                  <div className="text-2xl font-bold text-green-900">{formatCurrency(totalRevenue)}</div>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="text-blue-600 text-sm font-medium">Units Sold</div>
                  <div className="text-2xl font-bold text-blue-900">{totalUnits.toLocaleString()}</div>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <div className="text-purple-600 text-sm font-medium">Average Price</div>
                  <div className="text-2xl font-bold text-purple-900">{formatCurrency(averagePrice)}</div>
                </div>
              </div>

              {/* Sales Table */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">Recent Sales</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Units Sold
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Revenue
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Price per Unit
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {salesData.slice(0, 50).map((sale: any, index: number) => (
                        <tr key={sale.id || index} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {formatDate(sale.date)}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {sale.unitsSold.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-green-600">
                            {formatCurrency(sale.revenue)}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {formatCurrency(sale.revenue / sale.unitsSold)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {salesData.length > 50 && (
                  <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 text-center">
                    <p className="text-sm text-gray-600">
                      Showing first 50 of {salesData.length} sales records
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
