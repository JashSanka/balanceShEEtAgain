import { X, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AlertsPanel({ alerts, onClose, onRefresh }) {
  const handleMarkRead = async (alertId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/alerts/mark-read/${alertId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Wait a bit and refresh
      await new Promise(resolve => setTimeout(resolve, 300));
      await onRefresh();
      toast.success('Alert marked as read');
    } catch (error) {
      toast.error('Failed to mark alert as read');
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'critical':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      default:
        return <Info className="w-5 h-5 text-blue-600" />;
    }
  };

  const getAlertBg = (type) => {
    switch (type) {
      case 'critical':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'success':
        return 'bg-green-50 border-green-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      data-testid="alerts-panel"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Business Alerts</h2>
            {alerts.filter(a => !a.is_read).length > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {alerts.filter(a => !a.is_read).length} unread alert{alerts.filter(a => !a.is_read).length !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {alerts.filter(a => !a.is_read).length > 0 && (
              <Button
                size="sm"
                variant="outline"
                data-testid="mark-all-read-button"
                onClick={async () => {
                  try {
                    const token = localStorage.getItem('token');
                    const unreadAlerts = alerts.filter(a => !a.is_read);
                    
                    // Mark all as read in parallel
                    await Promise.all(
                      unreadAlerts.map(alert =>
                        axios.post(
                          `${API}/alerts/mark-read/${alert.id}`,
                          {},
                          { headers: { Authorization: `Bearer ${token}` } }
                        )
                      )
                    );
                    
                    // Wait a bit and refresh
                    await new Promise(resolve => setTimeout(resolve, 300));
                    await onRefresh();
                    toast.success('All alerts marked as read');
                  } catch (error) {
                    toast.error('Failed to mark all as read');
                  }
                }}
                className="text-xs"
              >
                Mark All Read
              </Button>
            )}
            <button
              data-testid="close-alerts-button"
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {alerts.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
              <p className="text-gray-600">No alerts at the moment. Everything looks good!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-xl border ${getAlertBg(alert.type)} ${
                    alert.is_read ? 'opacity-60' : ''
                  }`}
                  data-testid={`alert-${alert.id}`}
                >
                  <div className="flex items-start gap-3">
                    {getAlertIcon(alert.type)}
                    <div className="flex-1">
                      <p className="text-sm text-gray-900">{alert.message}</p>
                      <p className="text-xs text-gray-600 mt-1">
                        {new Date(alert.created_at).toLocaleString()}
                      </p>
                    </div>
                    {!alert.is_read && (
                      <Button
                        size="sm"
                        variant="ghost"
                        data-testid={`mark-read-${alert.id}`}
                        onClick={() => handleMarkRead(alert.id)}
                        className="text-xs"
                      >
                        Mark Read
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}