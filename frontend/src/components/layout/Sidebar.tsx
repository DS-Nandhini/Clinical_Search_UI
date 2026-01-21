import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  TestTube,
  User,
  Brain,
  Scan,
  FileText,
  ChevronLeft,
  ChevronRight,
  Activity,
} from 'lucide-react';

interface SidebarProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
  badge?: number;
}

/**
 * Sidebar Navigation Component
 * Hospital EMR-style sidebar with collapsible functionality
 */
export const Sidebar = ({ isCollapsed: controlledCollapsed, onToggle }: SidebarProps) => {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const location = useLocation();

  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalCollapsed(!internalCollapsed);
    }
  };

  const navItems: NavItem[] = [
    {
      id: 'patient-search',
      label: 'Patient Search',
      icon: <User className="h-5 w-5" />,
      path: '/uhid-search',
    },
    {
      id: 'research-search',
      label: 'Research Search',
      icon: <TestTube className="h-5 w-5" />,
      path: '/research-search',
    },
    {
      id: 'mri',
      label: 'MRI',
      icon: <Brain className="h-5 w-5" />,
      path: '/mri',
    },
    {
      id: 'ct-scan',
      label: 'CT Scan',
      icon: <Scan className="h-5 w-5" />,
      path: '/ct-scan',
    },
    {
      id: 'other-reports',
      label: 'Other Reports',
      icon: <FileText className="h-5 w-5" />,
      path: '/other-reports',
    },
  ];

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <div
      className={`relative flex h-screen flex-col border-r border-secondary-200 bg-white transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'
        }`}
    >
      {/* Logo/Header */}
      <div className="flex h-16 items-center border-b border-secondary-200 px-4">
        {!isCollapsed ? (
          <div className="flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary-600" />
            <h1 className="text-lg font-semibold text-secondary-900">MediCore EMR</h1>
          </div>
        ) : (
          <Activity className="h-6 w-6 text-primary-600" />
        )}
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-2">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <Link
              key={item.id}
              to={item.path}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${active
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-secondary-700 hover:bg-secondary-50 hover:text-secondary-900'
                } ${isCollapsed ? 'justify-center' : ''}`}
              title={isCollapsed ? item.label : undefined}
            >
              <span className={active ? 'text-primary-600' : 'text-secondary-500'}>
                {item.icon}
              </span>
              {!isCollapsed && (
                <>
                  <span className="flex-1">{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-semibold text-primary-700">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Toggle Button */}
      <div className="border-t border-secondary-200 p-2">
        <button
          onClick={handleToggle}
          className="flex w-full items-center justify-center rounded-lg p-2 text-secondary-600 hover:bg-secondary-100 hover:text-secondary-900"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <>
              <ChevronLeft className="h-5 w-5" />
              <span className="ml-2 text-sm font-medium">Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
