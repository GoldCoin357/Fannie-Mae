import { useState } from 'react'
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import {
  LayoutDashboard, AlertTriangle, Building2, TrendingUp,
  MessageSquare, ChevronRight, Bell
} from 'lucide-react'
import Dashboard from './pages/Dashboard'
import PropertiesPage from './pages/PropertiesPage'
import PropertyDetailPage from './pages/PropertyDetailPage'
import AVMPage from './pages/AVMPage'
import ChatPage from './pages/ChatPage'

export default function App() {
  const [chatOpen, setChatOpen] = useState(false)

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        {/* Header */}
        <header className="bg-fannie-blue text-white shadow-lg">
          <div className="max-w-screen-2xl mx-auto px-4 h-14 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-fannie-gold rounded flex items-center justify-center">
                <span className="text-fannie-blue font-black text-xs">FM</span>
              </div>
              <div>
                <span className="font-bold text-sm tracking-wide">Fannie Mae</span>
                <span className="text-blue-300 text-xs ml-2">Property Valuation Intelligence</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button className="p-1.5 hover:bg-white/10 rounded-lg relative">
                <Bell size={18} />
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-fannie-red rounded-full text-xs flex items-center justify-center">3</span>
              </button>
              <div className="text-sm text-blue-200">Analyst: J. Martinez</div>
            </div>
          </div>
        </header>

        <div className="flex flex-1 max-w-screen-2xl mx-auto w-full">
          {/* Sidebar */}
          <aside className="w-56 bg-white border-r border-gray-200 flex flex-col py-4 gap-1 shrink-0">
            <NavItem to="/" icon={<LayoutDashboard size={17} />} label="Dashboard" />
            <NavItem to="/properties" icon={<Building2 size={17} />} label="Properties" />
            <NavItem to="/avm" icon={<TrendingUp size={17} />} label="AVM Analysis" />
            <div className="mt-auto pt-4 border-t border-gray-100 mx-2">
              <button
                onClick={() => setChatOpen(!chatOpen)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium bg-fannie-blue text-white hover:bg-fannie-lightblue transition-colors"
              >
                <MessageSquare size={17} />
                AI Assistant
              </button>
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 overflow-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/properties" element={<PropertiesPage />} />
              <Route path="/properties/:id" element={<PropertyDetailPage />} />
              <Route path="/avm" element={<AVMPage />} />
              <Route path="/chat" element={<ChatPage embedded={false} />} />
            </Routes>
          </main>

          {/* Chat panel */}
          {chatOpen && (
            <aside className="w-96 border-l border-gray-200 bg-white flex flex-col">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-fannie-blue text-white">
                <div className="flex items-center gap-2">
                  <MessageSquare size={16} />
                  <span className="font-semibold text-sm">AI Valuation Assistant</span>
                </div>
                <button onClick={() => setChatOpen(false)} className="hover:bg-white/10 rounded p-1 text-xs">✕</button>
              </div>
              <div className="flex-1 overflow-hidden">
                <ChatPage embedded={true} />
              </div>
            </aside>
          )}
        </div>
      </div>
    </BrowserRouter>
  )
}

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex items-center gap-2.5 mx-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-blue-50 text-fannie-blue'
            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
        }`
      }
    >
      {icon}
      {label}
      <ChevronRight size={14} className="ml-auto opacity-40" />
    </NavLink>
  )
}
