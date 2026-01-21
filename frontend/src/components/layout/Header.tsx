import { Link, useLocation } from 'react-router-dom';
import { cn } from '@utils/cn';
import { useAuth } from '@hooks/useAuth';
import { useAppStore } from '@store/appStore';
import { Menu, X, Search, User, LogOut, Moon, Sun } from 'lucide-react';
import { Button } from '@components/common';

/**
 * Application Header component
 */
export const Header = () => {
  const location = useLocation();
  const { isAuthenticated, user, logout } = useAuth();
  const { sidebarOpen, toggleSidebar, theme, toggleTheme } = useAppStore();

  const navItems = [
    { path: '/', label: 'Home' },
    { path: '/dashboard', label: 'Dashboard' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-secondary-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Left section - Logo and mobile menu */}
        <div className="flex items-center gap-4">
          <button
            onClick={toggleSidebar}
            className="rounded-lg p-2 text-secondary-600 hover:bg-secondary-100 lg:hidden"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2">
            <Search className="h-6 w-6 text-primary-600" />
            <span className="text-xl font-bold text-secondary-900">
              {import.meta.env.VITE_APP_NAME || 'Lab Search'}
            </span>
          </Link>
        </div>

        {/* Center section - Navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                location.pathname === item.path
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-secondary-600 hover:bg-secondary-100 hover:text-secondary-900'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right section - User actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="rounded-lg p-2 text-secondary-600 hover:bg-secondary-100"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-secondary-600 md:block">{user?.name}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                leftIcon={<LogOut className="h-4 w-4" />}
              >
                <span className="hidden md:inline">Logout</span>
              </Button>
            </div>
          ) : (
            <Link to="/login">
              <Button variant="primary" size="sm" leftIcon={<User className="h-4 w-4" />}>
                Login
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
