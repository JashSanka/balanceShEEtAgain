import { ReactNode, useState } from 'react'
import { useSession } from 'next-auth/react'
import Navbar from './Navbar'
import Sidebar from './Sidebar'
import ShubhLabhChat from './ShubhLabhChat'
import ExportButtons from './ExportButtons'

interface LayoutProps {
  children: ReactNode
  showSidebar?: boolean
}

export default function Layout({ children, showSidebar = true }: LayoutProps) {
  const { data: session } = useSession()
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isExportOpen, setIsExportOpen] = useState(false)

  const handleChatOpen = () => {
    setIsChatOpen(true)
  }

  const handleExportOpen = () => {
    setIsExportOpen(true)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex">
        {session && showSidebar && (
          <div className="hidden md:block w-64 flex-shrink-0">
            <Sidebar 
              onChatOpen={handleChatOpen}
              onExportOpen={handleExportOpen}
            />
          </div>
        )}
        
        <main className={`flex-1 min-h-screen ${showSidebar ? 'ml-0' : ''}`}>
          <div className="container-centered py-6">
            {children}
          </div>
        </main>
      </div>

      {/* Global Chat Modal */}
      <ShubhLabhChat
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
      />

      {/* Global Export Modal */}
      <ExportButtons
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  )
}
