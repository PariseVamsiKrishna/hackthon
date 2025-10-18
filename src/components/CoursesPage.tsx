
import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {BookOpen, Plus, Users, Clock, Search, Filter, Star, Play, FileText} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { lumi } from '../lib/lumi'
import toast from 'react-hot-toast'

interface Course {
  _id: string
  teacher_id: string
  title: string
  description: string
  duration: string
  cover_url?: string
  materials?: Array<{
    title: string
    type: string
    url: string
  }>
  status: string
  created_at: string
  updated_at: string
}

interface Enrollment {
  _id: string
  course_id: string
  student_id: string
  status: string
  progress: number
  enrolled_at: string
}

interface Profile {
  _id: string
  user_id: string
  full_name: string
  role: string
}

export const CoursesPage: React.FC = () => {
  const { user } = useAuth()
  const [courses, setCourses] = useState<Course[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedFilter, setSelectedFilter] = useState('all')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newCourse, setNewCourse] = useState({
    title: '',
    description: '',
    duration: '',
    cover_url: ''
  })

  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null)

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

  const fetchData = useCallback(async () => {
    try {
      const [coursesResult, enrollmentsResult, profilesResult] = await Promise.all([
        lumi.entities.courses.list({}),
        lumi.entities.enrollments.list({}),
        lumi.entities.profiles.list({})
      ])

      setCourses(coursesResult.list || [])
      setEnrollments(enrollmentsResult.list || [])
      setProfiles(profilesResult.list || [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to load courses')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const getTeacherName = useCallback((teacherId: string) => {
    const teacher = profiles.find(p => p.user_id === teacherId)
    return teacher?.full_name || 'Unknown Teacher'
  }, [profiles])

  const isEnrolled = useCallback((courseId: string) => {
    return enrollments.some(e => e.course_id === courseId && e.student_id === user?.userId)
  }, [enrollments, user])

  const getEnrollmentProgress = useCallback((courseId: string) => {
    const enrollment = enrollments.find(e => e.course_id === courseId && e.student_id === user?.userId)
    return enrollment?.progress || 0
  }, [enrollments, user])

  const handleCreateCourse = async () => {
    if (!user || !currentProfile || currentProfile.role !== 'teacher') {
      toast.error('Only teachers can create courses')
      return
    }

    if (!newCourse.title || !newCourse.description) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      const courseData = {
        teacher_id: user.userId,
        title: newCourse.title,
        description: newCourse.description,
        duration: newCourse.duration || '4 weeks',
        cover_url: newCourse.cover_url || 'https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg',
        materials: [],
        status: 'published',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      await lumi.entities.courses.create(courseData)
      toast.success('Course created successfully!')
      setShowCreateModal(false)
      setNewCourse({ title: '', description: '', duration: '', cover_url: '' })
      fetchData()
    } catch (error) {
      console.error('Failed to create course:', error)
      toast.error('Failed to create course')
    }
  }

  const handleEnrollCourse = async (courseId: string) => {
    if (!user) {
      toast.error('Please sign in to enroll')
      return
    }

    if (isEnrolled(courseId)) {
      toast.info('You are already enrolled in this course')
      return
    }

    try {
      const enrollmentData = {
        course_id: courseId,
        student_id: user.userId,
        status: 'in_progress',
        progress: 0,
        enrolled_at: new Date().toISOString(),
        created_at: new Date().toISOString()
      }

      await lumi.entities.enrollments.create(enrollmentData)
      toast.success('Successfully enrolled in course!')
      fetchData()
    } catch (error) {
      console.error('Failed to enroll:', error)
      toast.error('Failed to enroll in course')
    }
  }

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.description.toLowerCase().includes(searchTerm.toLowerCase())
    
    if (selectedFilter === 'all') return matchesSearch
    if (selectedFilter === 'enrolled') return matchesSearch && isEnrolled(course._id)
    if (selectedFilter === 'my_courses' && currentProfile?.role === 'teacher') {
      return matchesSearch && course.teacher_id === user?.userId
    }
    
    return matchesSearch
  })

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Courses</h1>
            <p className="text-gray-600">
              {currentProfile?.role === 'teacher' 
                ? 'Manage your courses and create new ones'
                : 'Discover and enroll in courses'
              }
            </p>
          </div>
          
          {currentProfile?.role === 'teacher' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 md:mt-0 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus size={20} />
              <span>Create Course</span>
            </button>
          )}
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search courses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter size={20} className="text-gray-400" />
              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Courses</option>
                {currentProfile?.role === 'student' && (
                  <option value="enrolled">My Enrolled Courses</option>
                )}
                {currentProfile?.role === 'teacher' && (
                  <option value="my_courses">My Courses</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Courses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course, index) => (
            <motion.div
              key={course._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="relative h-48">
                <img
                  src={course.cover_url || 'https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg'}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
                {isEnrolled(course._id) && (
                  <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                    Enrolled
                  </div>
                )}
                {course.teacher_id === user?.userId && (
                  <div className="absolute top-4 right-4 bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                    Your Course
                  </div>
                )}
              </div>
              
              <div className="p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{course.title}</h3>
                <p className="text-gray-600 mb-4 line-clamp-3">{course.description}</p>
                
                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <div className="flex items-center space-x-1">
                    <Users size={16} />
                    <span>{getTeacherName(course.teacher_id)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Clock size={16} />
                    <span>{course.duration}</span>
                  </div>
                </div>

                {isEnrolled(course._id) && (
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>Progress</span>
                      <span>{getEnrollmentProgress(course._id)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${getEnrollmentProgress(course._id)}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                <div className="flex space-x-2">
                  {isEnrolled(course._id) ? (
                    <button className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2">
                      <Play size={16} />
                      <span>Continue Learning</span>
                    </button>
                  ) : course.teacher_id === user?.userId ? (
                    <button className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2">
                      <FileText size={16} />
                      <span>Manage Course</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleEnrollCourse(course._id)}
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Enroll Now
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredCourses.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No courses found</h3>
            <p className="text-gray-600">
              {searchTerm ? 'Try adjusting your search terms' : 'No courses available at the moment'}
            </p>
          </div>
        )}
      </div>

      {/* Create Course Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Create New Course</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Course Title *
                </label>
                <input
                  type="text"
                  value={newCourse.title}
                  onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter course title"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  value={newCourse.description}
                  onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter course description"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration
                </label>
                <input
                  type="text"
                  value={newCourse.duration}
                  onChange={(e) => setNewCourse({ ...newCourse, duration: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., 8 weeks"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cover Image URL
                </label>
                <input
                  type="url"
                  value={newCourse.cover_url}
                  onChange={(e) => setNewCourse({ ...newCourse, cover_url: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="https://example.com/image.jpg"
                />
              </div>
            </div>
            
            <div className="flex space-x-4 mt-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateCourse}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Course
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CoursesPage
