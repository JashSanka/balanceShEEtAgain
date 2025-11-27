import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { LogOut, Download, MessageCircle, Bell, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ProductCard from './ProductCard';
import ChartsPanel from './ChartsPanel';
import AlertsPanel from './AlertsPanel';
import ChatBot from './ChatBot';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [showChat, setShowChat] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    // Refresh alerts every 30 seconds
    const interval = setInterval(() => {
      fetchAlerts();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      // First, generate fresh alerts based on current products
      await axios.post(`${API}/alerts/generate`, {}, { headers });

      const [productsRes, alertsRes] = await Promise.all([
        axios.get(`${API}/products`, { headers }),
        axios.get(`${API}/alerts`, { headers })
      ]);

      const allProducts = productsRes.data;
      setProducts(allProducts);
      
      // Get top 2 products by profit
      const sortedByProfit = [...allProducts]
        .map(p => ({ ...p, profit: p.revenue - p.cost }))
        .sort((a, b) => b.profit - a.profit)
        .slice(0, 2);
      
      setTopProducts(sortedByProfit);
      setAlerts(alertsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchAlerts = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const alertsRes = await axios.get(`${API}/alerts`, { headers });
      setAlerts(alertsRes.data);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    }
  };

  const handleProductUpdate = async (productId, updatedData) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(
        `${API}/products/${productId}`,
        updatedData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setProducts(products.map((p) => (p.id === productId ? response.data : p)));
      toast.success('Product updated successfully');
      fetchData(); // Refresh to update top products
    } catch (error) {
      toast.error('Failed to update product');
    }
  };

  const handleExportCSV = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/export/csv`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'balancesheet_export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success('CSV exported successfully');
    } catch (error) {
      toast.error('Failed to export CSV');
    }
  };

  const handleExportPDF = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/export/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'balancesheet_report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success('PDF exported successfully');
    } catch (error) {
      toast.error('Failed to export PDF');
    }
  };

  const unreadAlerts = alerts.filter((a) => !a.is_read).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-medium text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" data-testid="dashboard">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Balance<span className="text-red-600">S</span>h<span className="text-red-600">EE</span>t
              </h1>
              <p className="text-sm text-gray-600">Welcome, {user.name}</p>
            </div>

            <div className="flex items-center gap-3">
              {/* Alerts Button */}
              <button
                data-testid="alerts-button"
                onClick={() => setShowAlerts(!showAlerts)}
                className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs flex items-center justify-center rounded-full">
                    {unreadAlerts}
                  </span>
                )}
              </button>

              {/* Products Button */}
              <Button
                data-testid="products-nav-button"
                onClick={() => navigate('/products')}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <Package className="w-4 h-4" />
                All Products
              </Button>

              {/* Chat Button */}
              <Button
                data-testid="chat-button"
                onClick={() => setShowChat(!showChat)}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                ShubhLabh AI
              </Button>

              {/* Export Buttons */}
              <Button
                data-testid="export-csv-button"
                onClick={handleExportCSV}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </Button>

              <Button
                data-testid="export-pdf-button"
                onClick={handleExportPDF}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <Download className="w-4 h-4" />
                Export PDF
              </Button>

              {/* Logout */}
              <Button
                data-testid="logout-button"
                onClick={onLogout}
                variant="ghost"
                size="sm"
                className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Top Products Section */}
          <div data-testid="top-products-section">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Top Performing Products</h2>
                <p className="text-sm text-gray-600">Based on profit</p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate('/products')}
                className="text-blue-600 hover:text-blue-700"
              >
                View All →
              </Button>
            </div>
            <div className="space-y-4">
              {topProducts.length > 0 ? (
                topProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onUpdate={handleProductUpdate}
                    showActions={false}
                  />
                ))
              ) : (
                <div className="bg-white rounded-2xl p-8 border border-gray-200 text-center">
                  <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 text-sm mb-4">No products yet</p>
                  <Button
                    size="sm"
                    onClick={() => navigate('/products')}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Add Products
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Dashboard/Analytics Section */}
          <div data-testid="analytics-section">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Analytics Dashboard</h2>
            <ChartsPanel products={products} />
          </div>
        </div>
      </main>

      {/* Alerts Panel */}
      {showAlerts && (
        <AlertsPanel alerts={alerts} onClose={() => setShowAlerts(false)} onRefresh={fetchData} />
      )}

      {/* Chat Bot */}
      {showChat && <ChatBot onClose={() => setShowChat(false)} />}
    </div>
  );
}