import React from 'react'
import { Outlet } from 'react-router-dom'
import { AuthProvider } from '@/contexts/auth.context'

export default function AuthLayout() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Outlet />
      </div>
    </AuthProvider>
  )
}