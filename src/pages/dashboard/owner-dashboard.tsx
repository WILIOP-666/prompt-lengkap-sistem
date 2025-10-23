import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth.context'
import { Users, Trophy, ShoppingCart, TrendingUp, Activity, DollarSign, Target, Settings } from 'lucide-react'

export default function OwnerDashboard() {
  const { user } = useAuth()

  const systemStats = [
    { title: 'Total Users', value: '2,456', change: '+18%', icon: Users, color: 'text-blue-600' },
    { title: 'Monthly Active Users', value: '1,823', change: '+12%', icon: Activity, color: 'text-green-600' },
    { title: 'Total Points in Circulation', value: '45,678', change: '+8%', icon: Trophy, color: 'text-purple-600' },
    { title: 'Total Orders', value: '892', change: '+25%', icon: ShoppingCart, color: 'text-orange-600' },
  ]

  const kpiMetrics = [
    { title: 'Average Attendance Rate', value: '82.5%', change: '+3.2%', icon: Target },
    { title: 'Average Points per Student', value: '156', change: '+12', icon: DollarSign },
    { title: 'Engagement Rate', value: '74.3%', change: '+5.1%', icon: TrendingUp },
    { title: 'Points Burn Rate', value: '68%', change: '-2%', icon: Activity },
  ]

  const recentActivity = [
    { type: 'user', description: '25 new users registered', time: '2 hours ago', impact: 'positive' },
    { type: 'system', description: 'Database backup completed', time: '4 hours ago', impact: 'neutral' },
    { type: 'performance', description: 'API response time improved by 15%', time: '6 hours ago', impact: 'positive' },
    { type: 'security', description: 'Security audit completed', time: '1 day ago', impact: 'positive' },
  ]

  const topPerformers = [
    { name: 'Alice Chen', points: 2840, level: 15, program: 'Computer Science' },
    { name: 'Bob Wilson', points: 2650, level: 14, program: 'Information Systems' },
    { name: 'Carol Davis', points: 2480, level: 13, program: 'Software Engineering' },
    { name: 'David Kim', points: 2320, level: 13, program: 'Data Science' },
    { name: 'Emma Johnson', points: 2150, level: 12, program: 'Cybersecurity' },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Owner Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          System overview and analytics for administrators.
        </p>
      </div>

      {/* System Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {systemStats.map((stat, index) => {
          const Icon = stat.icon
          return (
            <Card key={index}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  <span className="text-green-600">{stat.change}</span> from last month
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* KPI Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Key Performance Indicators</CardTitle>
          <CardDescription>
            System performance metrics and user engagement
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {kpiMetrics.map((kpi, index) => {
              const Icon = kpi.icon
              return (
                <div key={index} className="text-center">
                  <Icon className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <div className="text-2xl font-bold">{kpi.value}</div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{kpi.title}</p>
                  <p className="text-xs text-green-600 mt-1">{kpi.change}</p>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent System Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="mr-2 h-5 w-5 text-blue-600" />
              Recent System Activity
            </CardTitle>
            <CardDescription>
              Important system events and updates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className={`mt-1 w-2 h-2 rounded-full ${
                  activity.impact === 'positive' ? 'bg-green-500' :
                  activity.impact === 'negative' ? 'bg-red-500' : 'bg-gray-500'
                }`} />
                <div className="flex-1">
                  <p className="text-sm font-medium">{activity.description}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{activity.time}</p>
                </div>
                <Badge variant="outline" className="text-xs">
                  {activity.type}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Top Performing Students */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Trophy className="mr-2 h-5 w-5 text-yellow-600" />
              Top Performing Students
            </CardTitle>
            <CardDescription>
              Highest ranked students this month
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {topPerformers.map((student, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                    index === 0 ? 'bg-yellow-500' :
                    index === 1 ? 'bg-gray-400' :
                    index === 2 ? 'bg-orange-600' : 'bg-gray-600'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{student.name}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {student.program} • Level {student.level}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm">{student.points.toLocaleString()}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">points</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Executive Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Executive Actions</CardTitle>
          <CardDescription>
            System administration and configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
              <Users className="h-6 w-6" />
              <span className="text-sm">User Management</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
              <TrendingUp className="h-6 w-6" />
              <span className="text-sm">Analytics</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
              <Settings className="h-6 w-6" />
              <span className="text-sm">System Settings</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
              <Activity className="h-6 w-6" />
              <span className="text-sm">Audit Logs</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* System Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Database Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm font-medium">Healthy</span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Size: 2.4 GB • Uptime: 99.9%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">API Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">142ms</div>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Average response time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">System Load</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">34%</div>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              CPU and memory usage
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}