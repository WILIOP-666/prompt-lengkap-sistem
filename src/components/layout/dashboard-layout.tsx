import React, { useState } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/auth.context'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  LayoutDashboard,
  Calendar,
  Trophy,
  ShoppingCart,
  Users,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  BookOpen,
  Target,
  Award,
  CreditCard,
  Package,
  BarChart3,
  Shield,
  Crown,
  User
} from 'lucide-react'

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  roles?: ('user' | 'admin' | 'owner')[]
}

const navigationItems: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Schedule',
    href: '/schedule',
    icon: Calendar,
    roles: ['user']
  },
  {
    label: 'Attendance',
    href: '/attendance',
    icon: BookOpen,
  },
  {
    label: 'Points',
    href: '/points',
    icon: CreditCard,
  },
  {
    label: 'Events',
    href: '/events',
    icon: Trophy,
  },
  {
    label: 'Merchandise',
    href: '/merchandise',
    icon: ShoppingCart,
  },
  {
    label: 'Achievements',
    href: '/achievements',
    icon: Award,
    roles: ['user']
  },
  {
    label: 'Leaderboard',
    href: '/leaderboard',
    icon: Target,
    roles: ['user']
  },
]

const adminNavigationItems: NavItem[] = [
  {
    label: 'Classes',
    href: '/admin/classes',
    icon: BookOpen,
    roles: ['admin', 'owner']
  },
  {
    label: 'Students',
    href: '/admin/students',
    icon: Users,
    roles: ['admin', 'owner']
  },
  {
    label: 'NFC Cards',
    href: '/admin/nfc-cards',
    icon: CreditCard,
    roles: ['admin', 'owner']
  },
  {
    label: 'Points Management',
    href: '/admin/points',
    icon: CreditCard,
    roles: ['admin', 'owner']
  },
  {
    label: 'Merchandise Management',
    href: '/admin/merchandise',
    icon: Package,
    roles: ['admin', 'owner']
  },
  {
    label: 'Events Management',
    href: '/admin/events',
    icon: Trophy,
    roles: ['admin', 'owner']
  },
]

const ownerNavigationItems: NavItem[] = [
  {
    label: 'Analytics',
    href: '/owner/analytics',
    icon: BarChart3,
    roles: ['owner']
  },
  {
    label: 'User Management',
    href: '/owner/users',
    icon: Users,
    roles: ['owner']
  },
  {
    label: 'System Settings',
    href: '/owner/settings',
    icon: Settings,
    roles: ['owner']
  },
]

export default function DashboardLayout() {
  const { user, logout, userRole, isAdmin, isOwner } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    const result = await logout()
    if (result.success) {
      navigate('/login')
    }
  }

  const getRoleBadgeColor = (role: string | null) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
      case 'admin':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      default:
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    }
  }

  const getRoleIcon = (role: string | null) => {
    switch (role) {
      case 'owner':
        return <Crown className="h-3 w-3" />
      case 'admin':
        return <Shield className="h-3 w-3" />
      default:
        return <User className="h-3 w-3" />
    }
  }

  const filteredNavigationItems = navigationItems.filter(item =>
    !item.roles || item.roles.includes(userRole as any)
  )

  const filteredAdminItems = adminNavigationItems.filter(item =>
    !item.roles || item.roles.includes(userRole as any)
  )

  const filteredOwnerItems = ownerNavigationItems.filter(item =>
    !item.roles || item.roles.includes(userRole as any)
  )

  const allNavigationItems = [
    ...filteredNavigationItems,
    ...(isAdmin ? filteredAdminItems : []),
    ...(isOwner ? filteredOwnerItems : [])
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-gray-600 bg-opacity-75"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700
        transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  Student Points
                </h1>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* User Profile */}
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <Avatar>
                <AvatarImage src={user?.avatar_url || undefined} />
                <AvatarFallback>
                  {user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.full_name}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                  {user?.nim}
                </p>
                <Badge className={`mt-1 ${getRoleBadgeColor(userRole)}`}>
                  <div className="flex items-center space-x-1">
                    {getRoleIcon(userRole)}
                    <span className="text-xs capitalize">{userRole}</span>
                  </div>
                </Badge>
              </div>
            </div>

            {/* User Stats */}
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{user?.total_points || 0}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Points</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{user?.level || 1}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Level</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
            {allNavigationItems.map((item) => {
              const isActive = location.pathname === item.href
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`
                    group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                    ${isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }
                  `}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* User Actions */}
          <div className="px-4 py-4 border-t border-gray-200 dark:border-gray-700">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start">
                  <Settings className="mr-2 h-4 w-4" />
                  Settings & Account
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/settings">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/notifications">
                    <Bell className="mr-2 h-4 w-4" />
                    Notifications
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 lg:border-none">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden ml-2"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </Button>

          <div className="flex-1 flex items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex-1">
              {/* Breadcrumb or page title can go here */}
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                {allNavigationItems.find(item => item.href === location.pathname)?.label || 'Dashboard'}
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <Button variant="ghost" size="sm">
                <Bell className="h-4 w-4" />
              </Button>

              {/* User menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.avatar_url || undefined} />
                      <AvatarFallback>
                        {user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.full_name}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile">Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/settings">Settings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1">
          <div className="py-6">
            <div className="px-4 sm:px-6 lg:px-8">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}