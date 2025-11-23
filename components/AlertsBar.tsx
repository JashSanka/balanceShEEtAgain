import { useState, useEffect } from 'react'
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

export default function AlertsBar() {
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set())
  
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

  const dismissAlert = (alertId: string) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]))
  }

  const refreshAlerts = () => {
    mutate()
  }

  if (error) {
    return (
      <div className="bg-red-50 border-l-4 border-red-400 p-3">
        <div className="container-centered flex items-center justify-between">
          <span className="text-red-700 text-sm">Failed to load alerts</span>
          <button 
            onClick={refreshAlerts}
            className="text-red-600 hover:text-red-800 text-sm underline"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  // Filter out dismissed alerts
  const visibleAlerts = alerts.filter(alert => !dismissedAlerts.has(alert.id))

  if (visibleAlerts.length === 0) {
    return (
      <div className="bg-green-50 border-l-4 border-green-400 p-3">
        <div className="container-centered flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-green-700 text-sm font-medium">✅ All clear - No active alerts</span>
          </div>
          <button 
            onClick={refreshAlerts}
            className="text-green-600 hover:text-green-800 text-sm underline"
          >
            Refresh
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {visibleAlerts.map(alert => (
        <div
          key={alert.id}
          className={`alert-${alert.type} animate-fade-in`}
        >
          <div className="container-centered flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <span className={`font-medium text-sm alert-title`}>
                  {alert.type === 'critical' && '🔴'}
                  {alert.type === 'warning' && '⚠️'}
                  {alert.type === 'info' && 'ℹ️'}
                  {alert.type === 'success' && '🟢'}
                  {alert.type === 'news' && '📰'}
                  {alert.title}
                </span>
              </div>
              <p className="text-sm mt-1 alert-message truncate">
                {alert.message}
              </p>
            </div>
            <div className="flex items-center space-x-2 ml-4">
              <button
                onClick={() => dismissAlert(alert.id)}
                className="text-gray-400 hover:text-gray-600 text-sm"
                title="Dismiss alert"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      ))}
      
      {/* Refresh button when there are alerts */}
      {visibleAlerts.length > 0 && (
        <div className="bg-gray-50 p-2">
          <div className="container-centered flex justify-end">
            <button 
              onClick={refreshAlerts}
              className="text-gray-600 hover:text-gray-800 text-xs underline"
            >
              Refresh Alerts
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
