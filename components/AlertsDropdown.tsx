import { useState, useEffect, useRef } from 'react'
import useSWR from 'swr'

interface Alert {
  id: string
  type: 'critical' | 'warning' | 'info' | 'success' | 'news'
  title: string
  message: string
  timestamp: string
  productId?: string
}

const fetcher = (url: string) => fetch(url).then(res => res.json())

export default function AlertsDropdown() {
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set())
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  const { data: alerts = [], error, mutate } = useSWR<Alert[]>('/api/alerts', fetcher, {
    refreshInterval: 60000, // Poll every 60 seconds
    revalidateOnFocus: false,
  })

  // Load dismissed alerts from localStorage on mount
  useEffect(() => {
    const dismissed = localStorage.getItem('dismissedAlerts')
    if (dismissed) {
      setDismissedAlerts(new Set(JSON.parse(dismissed)))
    }
  }, [])

  // Save dismissed alerts to localStorage
  useEffect(() => {
    localStorage.setItem('dismissedAlerts', JSON.stringify(Array.from(dismissedAlerts)))
  }, [dismissedAlerts])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const dismissAlert = (alertId: string) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]))
  }

  const refreshAlerts = () => {
    mutate()
  }

  // Filter out dismissed alerts
  const visibleAlerts = alerts.filter(alert => !dismissedAlerts.has(alert.id))
  
  // Count alerts by type
  const criticalCount = visibleAlerts.filter(alert => alert.type === 'critical').length
  const warningCount = visibleAlerts.filter(alert => alert.type === 'warning').length
  const successCount = visibleAlerts.filter(alert => alert.type === 'success').length
  const totalCount = visibleAlerts.length

  // Determine bell icon color based on alert types
  const getBellColor = () => {
    if (criticalCount > 0) return 'text-red-600'
    if (warningCount > 0) return 'text-orange-500'
    if (successCount > 0) return 'text-green-600'
    return 'text-gray-400'
  }

  const getBellBadgeColor = () => {
    if (criticalCount > 0) return 'bg-red-500'
    if (warningCount > 0) return 'bg-orange-500'
    if (successCount > 0) return 'bg-green-500'
    return 'bg-blue-500'
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Icon Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-lg hover:bg-gray-100 transition-colors ${getBellColor()}`}
        title={`${totalCount} notification${totalCount !== 1 ? 's' : ''}`}
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        
        {/* Badge */}
        {totalCount > 0 && (
          <span className={`absolute -top-1 -right-1 ${getBellBadgeColor()} text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium`}>
            {totalCount > 99 ? '99+' : totalCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-96 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">
                Notifications {totalCount > 0 && `(${totalCount})`}
              </h3>
              <button
                onClick={refreshAlerts}
                className="text-gray-500 hover:text-gray-700 text-sm"
                title="Refresh notifications"
              >
                🔄
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="max-h-80 overflow-y-auto">
            {error ? (
              <div className="p-4 text-center">
                <div className="text-red-500 text-2xl mb-2">⚠️</div>
                <p className="text-red-600 text-sm">Failed to load notifications</p>
                <button 
                  onClick={refreshAlerts}
                  className="mt-2 text-red-600 hover:text-red-800 text-sm underline"
                >
                  Try again
                </button>
              </div>
            ) : visibleAlerts.length === 0 ? (
              <div className="p-6 text-center">
                <div className="text-green-500 text-3xl mb-2">✅</div>
                <p className="text-gray-600 text-sm font-medium">All clear!</p>
                <p className="text-gray-500 text-xs mt-1">No active notifications</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {visibleAlerts.map(alert => (
                  <div
                    key={alert.id}
                    className={`p-4 hover:bg-gray-50 transition-colors alert-${alert.type}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-sm font-medium alert-title">
                            {alert.type === 'critical' && '🔴'}
                            {alert.type === 'warning' && '⚠️'}
                            {alert.type === 'info' && 'ℹ️'}
                            {alert.type === 'success' && '🟢'}
                            {alert.type === 'news' && '📰'}
                            {alert.title}
                          </span>
                        </div>
                        <p className="text-xs alert-message">
                          {alert.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(alert.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <button
                        onClick={() => dismissAlert(alert.id)}
                        className="ml-2 text-gray-400 hover:text-gray-600 text-sm flex-shrink-0"
                        title="Dismiss notification"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {visibleAlerts.length > 0 && (
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
              <button
                onClick={() => {
                  visibleAlerts.forEach(alert => dismissAlert(alert.id))
                }}
                className="text-xs text-gray-600 hover:text-gray-800"
              >
                Dismiss all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
