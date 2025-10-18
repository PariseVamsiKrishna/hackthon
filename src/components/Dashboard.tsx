
import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {BookOpen, Users, FileText, Award, TrendingUp, Calendar, Plus, Bell, Settings, LogOut, GraduationCap, BarChart3, MessageSquare} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { lumi } from '../lib/lumi'
import CoursesPage from './CoursesPage'
import AssignmentsPage from './AssignmentsPage'
import AnalyticsPage from './AnalyticsPage'
import ForumPage from './ForumPage'
import BadgesPage from './BadgesPage'

export const Dashboard: React.FC = () => {
  const { user, profile, signOut } = useAuth()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [stats, setStats] = useState({
    courses: 0,
    assignments: 0,
    students: 0,
    completedAssignments: 0
  })

  const fetchStats = useCallback(async () => {
    if (!user || !profile) return

    try {
      if (profile.role === 'teacher') {
        const [coursesResult, assignmentsResult, enrollmentsResult] = await Promise.all([
          lumi.entities.courses.list({ filter: { teacher_id: user.userId } }),
          lumi.entities.assignments.list({}),
          lumi.entities.enrollments.list({})
        ])

        const teacherCourses = coursesResult.list || []
        const teacherCourseIds = teacherCourses.map(c => c._id)
        const teacherAssignments = (assignmentsResult.list || []).filter(a => 
          teacherCourseIds.includes(a.course_id)
        )
        const enrolledStudents = (enrollmentsResult.list || []).filter(e => 
          teacherCourseIds.includes(e.course_id)
        )

        setStats({
          courses: teacherCourses.length,
          assignments: teacherAssignments.length,
          students: enrolledStudents.length,
          completedAssignments: 0
        })
      } else {
        const [enrollmentsResult, submissionsResult, gradesResult] = await Promise.all([
          lumi.entities.enrollments.list({ filter: { student_id: user.userId } }),
          lumi.entities.submissions.list({ filter: { student_id: user.userId } }),
          lumi.entities.grades.list({})
        ])

        const enrollments = enrollmentsResult.list || []
        const submissions = submissionsResult.list || []
        const studentGrades = (gradesResult.list || []).filter(g => 
          submissions.some(s => s._id === g.submission_id)
        )

        setStats({
          courses: enrollments.length,
          assignments: submissions.length,
          students: 0,
          completedAssignments: studentGrades.length
        })
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }, [user, profile])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'courses', label: 'Courses', icon: BookOpen },
    { id: 'assignments', label: 'Assignments', icon: FileText },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'forum', label: 'Forum', icon: MessageSquare },
    { id: 'badges', label: 'Badges', icon: Award }
  ]

  const renderContent = () => {
    switch (activeTab) {
      case 'courses':
        return <CoursesPage />
      case 'assignments':
        return <AssignmentsPage />
      case 'analytics':
        return <AnalyticsPage />
      case 'forum':
        return <ForumPage />
      case 'badges':
        return <BadgesPage />
      default:
        return (
          <div className="space-y-8">
            {/* Welcome Section */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-8 text-white">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white/20 rounded-full">
                  {profile?.role === 'teacher' ? (
                    <GraduationCap size={32} />
                  ) : (
                    <BookOpen size={32} />
                  )}
                </div>
                <div>
                  <h1 className="text-3xl font-bold">
                    Welcome back, {profile?.full_name || 'User'}!
                  </h1>
                  <p className="text-blue-100 text-lg">
                    {profile?.role === 'teacher' 
                      ? 'Ready to inspire and educate your students today?'
                      : 'Ready to continue your learning journey?'
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl p-6 shadow-sm border"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      {profile?.role === 'teacher' ? 'My Courses' : 'Enrolled Courses'}
                    </p>
                    <p className="text-3xl font-bold text-gray-900">{stats.courses}</p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <BookOpen className="text-blue-600" size={24} />
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-xl p-6 shadow-sm border"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      {profile?.role === 'teacher' ? 'Assignments Created' : 'Assignments Submitted'}
                    </p>
                    <p className="text-3xl font-bold text-gray-900">{stats.assignments}</p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-full">
                    <FileText className="text-green-600" size={24} />
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-xl p-6 shadow-sm border"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      {profile?.role === 'teacher' ? 'Total Students' : 'Completed Assignments'}
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {profile?.role === 'teacher' ? stats.students : stats.completedAssignments}
                    </p>
                  </div>
                  <div className="p-3 bg-purple-100 rounded-full">
                    {profile?.role === 'teacher' ? (
                      <Users className="text-purple-600" size={24} />
                    ) : (
                      <Award className="text-purple-600" size={24} />
                    )}
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-xl p-6 shadow-sm border"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Progress</p>
                    <p className="text-3xl font-bold text-gray-900">85%</p>
                  </div>
                  <div className="p-3 bg-orange-100 rounded-full">
                    <TrendingUp className="text-orange-600" size={24} />
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {profile?.role === 'teacher' ? (
                  <>
                    <button
                      onClick={() => setActiveTab('courses')}
                      className="flex items-center space-x-3 p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      <Plus className="text-blue-600" size={20} />
                      <span className="font-medium text-blue-900">Create New Course</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('assignments')}
                      className="flex items-center space-x-3 p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                    >
                      <Plus className="text-green-600" size={20} />
                      <span className="font-medium text-green-900">Create Assignment</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('analytics')}
                      className="flex items-center space-x-3 p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
                    >
                      <BarChart3 className="text-purple-600" size={20} />
                      <span className="font-medium text-purple-900">View Analytics</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setActiveTab('courses')}
                      className="flex items-center space-x-3 p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      <BookOpen className="text-blue-600" size={20} />
                      <span className="font-medium text-blue-900">Browse Courses</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('assignments')}
                      className="flex items-center space-x-3 p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                    >
                      <FileText className="text-green-600" size={20} />
                      <span className="font-medium text-green-900">View Assignments</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('badges')}
                      className="flex items-center space-x-3 p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
                    >
                      <Award className="text-purple-600" size={20} />
                      <span className="font-medium text-purple-900">View Badges</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
              <div className="space-y-4">
                <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                  <div className="p-2 bg-blue-100 rounded-full">
                    <BookOpen className="text-blue-600" size={16} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">
                      {profile?.role === 'teacher' 
                        ? 'New student enrolled in React Fundamentals'
                        : 'You enrolled in React Fundamentals'
                      }
                    </p>
                    <p className="text-sm text-gray-500">2 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                  <div className="p-2 bg-green-100 rounded-full">
                    <FileText className="text-green-600" size={16} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">
                      {profile?.role === 'teacher' 
                        ? 'Assignment submitted by student'
                        : 'Assignment graded: JavaScript Basics'
                      }
                    </p>
                    <p className="text-sm text-gray-500">1 day ago</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg">
        <div className="p-6">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <GraduationCap className="text-blue-600" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">EduLMS</h1>
              <p className="text-sm text-gray-500 capitalize">{profile?.role || 'User'}</p>
            </div>
          </div>
        </div>

        <nav className="px-4 pb-4">
          <div className="space-y-2">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeTab === item.id
                    ? 'bg-blue-100 text-blue-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-8 pt-8 border-t border-gray-200">
            <div className="space-y-2">
              <button className="w-full flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-gray-100 rounded-lg text-left transition-colors">
                <Settings size={20} />
                <span>Settings</span>
              </button>
              <button 
                onClick={signOut}
                className="w-full flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-gray-100 rounded-lg text-left transition-colors"
              >
                <LogOut size={20} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b border-gray-200 px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 capitalize">
                {activeTab === 'dashboard' ? 'Dashboard' : activeTab}
              </h2>
            </div>
            <div className="flex items-center space-x-4">
              <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                <Bell size={20} />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-white font-medium">
                  {profile?.full_name?.charAt(0) || 'U'}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{profile?.full_name || 'User'}</p>
                  <p className="text-xs text-gray-500 capitalize">{profile?.role || 'Student'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="p-8">
          {renderContent()}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
