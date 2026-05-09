import React, { useState } from 'react'
import { Home, TrendingUp, Settings, LogOut, Menu, X } from 'lucide-react'

export default function Header({ currentPage, setCurrentPage, user, onLogout }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navItems = [
    { id: 'home', label: 'Daily Expenses', icon: Home },
    { id: 'wealth', label: 'Net Worth', icon: TrendingUp },
    { id: 'config', label: 'Settings', icon: Settings }
  ]

  const handleNavClick = (pageId) => {
    setCurrentPage(pageId)
    setMobileMenuOpen(false)
  }

  return (
    <header className="fixed top-0 left-0 right-0 bg-surface shadow-md border-b border-gray-200 z-50">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">KF</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-text">Kilgosca Finance</h1>
            <p className="text-xs text-muted">Family Finances</p>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
                  currentPage === item.id
                    ? 'bg-primary text-white'
                    : 'text-text hover:bg-background'
                }`}
              >
                <Icon size={18} />
                <span className="text-sm font-semibold">{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Desktop User Section */}
        <div className="hidden md:flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-semibold text-text">{user?.email}</p>
            <p className="text-xs text-muted">Logged in</p>
          </div>
          <button
            onClick={onLogout}
            className="px-4 py-2 bg-error text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden flex items-center gap-2">
          <button
            onClick={onLogout}
            className="p-2 text-error hover:bg-background rounded-lg transition"
            title="Log out"
          >
            <LogOut size={20} />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-text hover:bg-background rounded-lg transition"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-background">
          <div className="max-w-6xl mx-auto px-4 py-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full px-4 py-3 rounded-lg transition flex items-center gap-2 ${
                    currentPage === item.id
                      ? 'bg-primary text-white'
                      : 'text-text hover:bg-white'
                  }`}
                >
                  <Icon size={18} />
                  <span className="text-sm font-semibold">{item.label}</span>
                </button>
              )
            })}

            <div className="pt-4 border-t border-gray-200">
              <p className="text-xs text-muted px-4 py-2">{user?.email}</p>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
