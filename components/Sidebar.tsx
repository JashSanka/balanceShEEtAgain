import Link from 'next/link'
import { useRouter } from 'next/router'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: '📊' },
  { name: 'Products', href: '/products', icon: '📦' },
  { name: 'Upload Data', href: '/dashboard/upload', icon: '📤' },
  { name: 'Reports', href: '/reports', icon: '📈' },
]

interface SidebarProps {
  onChatOpen?: () => void
  onExportOpen?: () => void
}

export default function Sidebar({ onChatOpen, onExportOpen }: SidebarProps) {
  const router = useRouter()

  const handleViewReports = () => {
    router.push('/reports')
  }

  const handleChatOpen = () => {
    if (onChatOpen) {
      onChatOpen()
    } else {
      // Fallback: try to find and click the chat button in the dashboard
      const chatButton = document.querySelector('[data-chat-button]') as HTMLButtonElement
      if (chatButton) {
        chatButton.click()
      }
    }
  }

  const handleExportOpen = () => {
    if (onExportOpen) {
      onExportOpen()
    } else {
      // Fallback: trigger export functionality
      window.open('/api/export?format=csv', '_blank')
    }
  }

  return (
    <div className="h-screen bg-white border-r border-gray-200 p-4">
      <nav className="space-y-2">
        {navigation.map((item) => {
          const isActive = router.pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`
                flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${isActive 
                  ? 'bg-primary text-white' 
                  : 'text-gray-700 hover:bg-gray-100 hover:text-primary'
                }
              `}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.name}</span>
            </Link>
          )
        })}
      </nav>
      
      <div className="mt-8 pt-8 border-t border-gray-200">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Quick Actions
        </h3>
        <div className="space-y-2">
          <button 
            onClick={handleViewReports}
            className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            📈 View Reports
          </button>
          <button 
            onClick={handleChatOpen}
            className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            💬 Chat with Shubh Labh
          </button>
          <button 
            onClick={handleExportOpen}
            className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            📥 Export Data
          </button>
        </div>
      </div>
    </div>
  )
}
