
import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {BarChart3, TrendingUp, Users, Award, Clock, Target} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { lumi } from '../lib/lumi'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
)

interface AnalyticsData {
  totalCourses: number
  completedCourses: number
  totalAssignments: number
  completedAssignments: number
  averageScore: number
  totalPoints: number
  badgesEarned: number
  timeSpent: number
  progressData: {
    labels: string[]
    scores: number[]
  }
  courseDistribution: {
    labels: string[]
    data: number[]
  }
  monthlyProgress: {
    labels: string[]
    assignments: number[]
    scores: number[]
  }
}

interface Profile {
  _id: string
  user_id: string
  full_name: string
  role: string
}

export const AnalyticsPage: React.FC = () => {
  const { user } = useAuth()
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    totalCourses: 0,
    completedCourses: 0,
    totalAssignments: 0,
    completedAssignments: 0,
    averageScore: 0,
    totalPoints: 0,
    badgesEarned: 0,
    timeSpent: 0,
    progressData: { labels: [], scores: [] },
    courseDistribution: { labels: [], data: [] },
    monthlyProgress: { labels: [], assignments: [], scores: [] }
  })
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('month')

  const fetchProfile = useCallback(async () => {
    if (!user) return

    try {
      const { list: profilesList } = await lumi.entities.profiles.list({
        filter: { user_id: user.userId }
      })
      
      if (profilesList && profilesList.length > 0) {
        setCurrentProfile(profilesList[0])
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error)
    }
  }, [user])

  const fetchAnalyticsData = useCallback(async () => {
    if (!user) return

    try {
      const [
        enrollments,
        submissions,
        grades,
        badges,
        points,
        courses,
        assignments
      ] = await Promise.all([
        lumi.entities.enrollments.list({ filter: { student_id: user.userId } }),
        lumi.entities.submissions.list({ filter: { student_id: user.userId } }),
        lumi.entities.grades.list({}),
        lumi.entities.badges.list({ filter: { user_id: user.userId } }),
        lumi.entities.leaderboard_points.list({ filter: { user_id: user.userId } }),
        lumi.entities.courses.list({}),
        lumi.entities.assignments.list({})
      ])

      const userEnrollments = enrollments.list || []
      const userSubmissions = submissions.list || []
      const allGrades = grades.list || []
      const userBadges = badges.list || []
      const userPoints = points.list || []
      const allCourses = courses.list || []
      const allAssignments = assignments.list || []

      // Calculate basic stats
      const totalCourses = userEnrollments.length
      const completedCourses = userEnrollments.filter(e => e.status === 'completed').length
      const totalAssignments = userSubmissions.length
      const completedAssignments = userSubmissions.filter(s => s.graded).length
      const totalPoints = userPoints.reduce((sum, p) => sum + p.points, 0)
      const badgesEarned = userBadges.length

      // Calculate average score
      const submissionIds = userSubmissions.map(s => s._id)
      const userGrades = allGrades.filter(g => submissionIds.includes(g.submission_id))
      const averageScore = userGrades.length > 0 
        ? Math.round(userGrades.reduce((sum, g) => sum + g.score, 0) / userGrades.length)
        : 0

      // Progress data for recent assignments
      const recentGrades = userGrades
        .sort((a, b) => new Date(b.graded_at).getTime() - new Date(a.graded_at).getTime())
        .slice(0, 10)
        .reverse()

      const progressData = {
        labels: recentGrades.map((_, index) => `Assignment ${index + 1}`),
        scores: recentGrades.map(g => g.score)
      }

      // Course distribution
      const courseStats = userEnrollments.reduce((acc, enrollment) => {
        const course = allCourses.find(c => c._id === enrollment.course_id)
        if (course) {
          acc[course.title] = (acc[course.title] || 0) + 1
        }
        return acc
      }, {} as Record<string, number>)

      const courseDistribution = {
        labels: Object.keys(courseStats),
        data: Object.values(courseStats)
      }

      // Monthly progress (mock data for demo)
      const monthlyProgress = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        assignments: [2, 4, 3, 5, 2, 6],
        scores: [85, 78, 92, 88, 94, 87]
      }

      setAnalyticsData({
        totalCourses,
        completedCourses,
        totalAssignments,
        completedAssignments,
        averageScore,
        totalPoints,
        badgesEarned,
        timeSpent: Math.floor(Math.random() * 100) + 50, // Mock data
        progressData,
        courseDistribution,
        monthlyProgress
      })
    } catch (error) {
      console.error('Failed to fetch analytics data:', error)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  useEffect(() => {
    fetchAnalyticsData()
  }, [fetchAnalyticsData])

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  }

  const progressChartData = {
    labels: analyticsData.progressData.labels,
    datasets: [
      {
        label: 'Assignment Scores',
        data: analyticsData.progressData.scores,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
      },
    ],
  }

  const monthlyChartData = {
    labels: analyticsData.monthlyProgress.labels,
    datasets: [
      {
        label: 'Assignments Completed',
        data: analyticsData.monthlyProgress.assignments,
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        yAxisID: 'y',
      },
      {
        label: 'Average Score',
        data: analyticsData.monthlyProgress.scores,
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        yAxisID: 'y1',
      },
    ],
  }

  const courseDistributionData = {
    labels: analyticsData.courseDistribution.labels,
    datasets: [
      {
        data: analyticsData.courseDistribution.data,
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(16, 185, 129, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(139, 92, 246, 0.8)',
        ],
        borderWidth: 0,
      },
    ],
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Courses',
      value: analyticsData.totalCourses,
      subtitle: `${analyticsData.completedCourses} completed`,
      icon: Users,
      color: 'bg-blue-500',
      change: '+12%'
    },
    {
      title: 'Assignments',
      value: analyticsData.completedAssignments,
      subtitle: `${analyticsData.totalAssignments} total`,
      icon: Target,
      color: 'bg-green-500',
      change: '+8%'
    },
    {
      title: 'Average Score',
      value: `${analyticsData.averageScore}%`,
      subtitle: 'Overall performance',
      icon: TrendingUp,
      color: 'bg-purple-500',
      change: '+5%'
    },
    {
      title: 'Total Points',
      value: analyticsData.totalPoints,
      subtitle: `${analyticsData.badgesEarned} badges earned`,
      icon: Award,
      color: 'bg-yellow-500',
      change: '+15%'
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics Dashboard</h1>
            <p className="text-gray-600">Track your learning progress and performance</p>
          </div>
          
          <div className="mt-4 md:mt-0">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
              <option value="year">Last Year</option>
            </select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-xl shadow-sm p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
                <span className="text-sm font-medium text-green-600">{stat.change}</span>
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</div>
              <div className="text-sm text-gray-600">{stat.subtitle}</div>
            </motion.div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Progress Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-xl shadow-sm p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Assignment Scores</h3>
            {analyticsData.progressData.scores.length > 0 ? (
              <Line data={progressChartData} options={chartOptions} />
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                <div className="text-center">
                  <BarChart3 className="mx-auto h-12 w-12 mb-4" />
                  <p>No assignment data available</p>
                </div>
              </div>
            )}
          </motion.div>

          {/* Course Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-xl shadow-sm p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Enrollment</h3>
            {analyticsData.courseDistribution.data.length > 0 ? (
              <Doughnut 
                data={courseDistributionData} 
                options={{
                  responsive: true,
                  plugins: {
                    legend: {
                      position: 'bottom' as const,
                    },
                  },
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                <div className="text-center">
                  <Users className="mx-auto h-12 w-12 mb-4" />
                  <p>No course data available</p>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Monthly Progress Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-xl shadow-sm p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Progress Overview</h3>
          <Bar 
            data={monthlyChartData} 
            options={{
              responsive: true,
              plugins: {
                legend: {
                  position: 'top' as const,
                },
              },
              scales: {
                y: {
                  type: 'linear' as const,
                  display: true,
                  position: 'left' as const,
                  beginAtZero: true,
                },
                y1: {
                  type: 'linear' as const,
                  display: true,
                  position: 'right' as const,
                  beginAtZero: true,
                  grid: {
                    drawOnChartArea: false,
                  },
                },
              },
            }}
          />
        </motion.div>

        {/* Learning Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white rounded-xl shadow-sm p-6 mt-8"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Learning Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <Clock className="mx-auto h-8 w-8 text-blue-600 mb-2" />
              <div className="text-2xl font-bold text-blue-600">{analyticsData.timeSpent}h</div>
              <div className="text-sm text-gray-600">Time Spent Learning</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <Target className="mx-auto h-8 w-8 text-green-600 mb-2" />
              <div className="text-2xl font-bold text-green-600">
                {Math.round((analyticsData.completedAssignments / Math.max(analyticsData.totalAssignments, 1)) * 100)}%
              </div>
              <div className="text-sm text-gray-600">Completion Rate</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <Award className="mx-auto h-8 w-8 text-purple-600 mb-2" />
              <div className="text-2xl font-bold text-purple-600">{analyticsData.badgesEarned}</div>
              <div className="text-sm text-gray-600">Badges Earned</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default AnalyticsPage
