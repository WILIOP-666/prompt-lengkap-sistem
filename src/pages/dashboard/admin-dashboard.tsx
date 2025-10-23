import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth.context'
import { Users, Calendar, ShoppingCart, Trophy, CheckCircle, Clock, AlertCircle, TrendingUp } from 'lucide-react'

export default function AdminDashboard() {
  const { user } = useAuth()

  const stats = [
    { title: 'Total Students', value: '1,234', change: '+12%', icon: Users },
    { title: 'Classes Today', value: '8', change: '+2', icon: Calendar },
    { title: 'Pending Orders', value: '15', change: '-3', icon: ShoppingCart },
    { title: 'Active Events', value: '3', change: '+1', icon: Trophy },
  ]

  const recentAttendance = [
    { student: 'John Doe', class: 'Database Systems', time: '2 min ago', status: 'present' },
    { student: 'Jane Smith', class: 'Web Development', time: '5 min ago', status: 'late' },
    { student: 'Bob Johnson', class: 'Data Structures', time: '10 min ago', status: 'present' },
  ]

  const pendingApprovals = [
    { type: 'Points', student: 'Alice Brown', amount: 50, reason: 'Extra project work' },
    { type: 'Order', student: 'Charlie Wilson', item: 'University Hoodie', points: 200 },
    { type: 'Achievement', student: 'Diana Prince', badge: 'Event Enthusiast' },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Admin Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage students, classes, and monitor system activity.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon
          return (
            <Card key={index}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  <span className={
                    stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'
                  }>
                    {stat.change}
                  </span>{' '}
                  from yesterday
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Attendance Feed */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="mr-2 h-5 w-5 text-green-600" />
              Live Attendance Feed
            </CardTitle>
            <CardDescription>
              Students checking in right now
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentAttendance.map((attendance, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div>
                  <p className="font-medium">{attendance.student}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {attendance.class} • {attendance.time}
                  </p>
                </div>
                <Badge variant={
                  attendance.status === 'present' ? 'default' :
                  attendance.status === 'late' ? 'secondary' : 'destructive'
                }>
                  {attendance.status}
                </Badge>
              </div>
            ))}
            <div className="mt-4 pt-4 border-t">
              <Button variant="outline" className="w-full">
                Start Live Check-in Session
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertCircle className="mr-2 h-5 w-5 text-yellow-600" />
              Pending Approvals
            </CardTitle>
            <CardDescription>
              Items requiring your attention
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingApprovals.map((item, index) => (
              <div key={index} className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                    {item.type}
                  </Badge>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    {item.student}
                  </span>
                </div>
                <p className="text-sm">
                  {'amount' in item && `${item.amount} points - ${item.reason}`}
                  {'item' in item && `${item.item} - ${item.points} points`}
                  {'badge' in item && `Badge: ${item.badge}`}
                </p>
                <div className="flex space-x-2 mt-2">
                  <Button size="sm" variant="default">Approve</Button>
                  <Button size="sm" variant="outline">Reject</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common administrative tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
              <Users className="h-6 w-6" />
              <span className="text-sm">Manage Students</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
              <Calendar className="h-6 w-6" />
              <span className="text-sm">Create Class</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
              <Trophy className="h-6 w-6" />
              <span className="text-sm">Create Event</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
              <ShoppingCart className="h-6 w-6" />
              <span className="text-sm">Manage Orders</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* System Health */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Today's Attendance Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">87.3%</div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              156 of 179 students attended
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Points Distributed Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">2,450</div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Across all activities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Active NFC Cards</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">1,198</div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              36 cards inactive/lost
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}