
import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {FileText, Plus, Calendar, Clock, CheckCircle, AlertCircle, Upload, Download} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { lumi } from '../lib/lumi'
import toast from 'react-hot-toast'
import { format, isAfter, parseISO } from 'date-fns'

interface Assignment {
  _id: string
  course_id: string
  title: string
  description: string
  due_at: string
  attachment_url?: string
  max_score: number
  weight: number
  created_at: string
}

interface Submission {
  _id: string
  assignment_id: string
  student_id: string
  file_url?: string
  notes: string
  submitted_at: string
  graded: boolean
  late_submission: boolean
}

interface Grade {
  _id: string
  submission_id: string
  score: number
  feedback: string
  graded_at: string
  graded_by: string
}

interface Course {
  _id: string
  title: string
  teacher_id: string
}

interface Profile {
  _id: string
  user_id: string
  full_name: string
  role: string
}

export const AssignmentsPage: React.FC = () => {
  const { user } = useAuth()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedTab, setSelectedTab] = useState<'all' | 'pending' | 'completed' | 'graded'>('all')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showSubmissionModal, setShowSubmissionModal] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null)
  const [newAssignment, setNewAssignment] = useState({
    course_id: '',
    title: '',
    description: '',
    due_at: '',
    max_score: 100,
    weight: 1
  })
  const [submissionData, setSubmissionData] = useState({
    notes: '',
    file_url: ''
  })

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
      const [assignmentsResult, submissionsResult, gradesResult, coursesResult] = await Promise.all([
        lumi.entities.assignments.list({}),
        lumi.entities.submissions.list({}),
        lumi.entities.grades.list({}),
        lumi.entities.courses.list({})
      ])

      setAssignments(assignmentsResult.list || [])
      setSubmissions(submissionsResult.list || [])
      setGrades(gradesResult.list || [])
      setCourses(coursesResult.list || [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to load assignments')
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

  const getCourseName = useCallback((courseId: string) => {
    const course = courses.find(c => c._id === courseId)
    return course?.title || 'Unknown Course'
  }, [courses])

  const getSubmission = useCallback((assignmentId: string) => {
    return submissions.find(s => s.assignment_id === assignmentId && s.student_id === user?.userId)
  }, [submissions, user])

  const getGrade = useCallback((submissionId: string) => {
    return grades.find(g => g.submission_id === submissionId)
  }, [grades])

  const isOverdue = useCallback((dueDate: string) => {
    return isAfter(new Date(), parseISO(dueDate))
  }, [])

  const getAssignmentStatus = useCallback((assignment: Assignment) => {
    const submission = getSubmission(assignment._id)
    if (!submission) {
      return isOverdue(assignment.due_at) ? 'overdue' : 'pending'
    }
    if (submission.graded) {
      return 'graded'
    }
    return 'submitted'
  }, [getSubmission, isOverdue])

  const filteredAssignments = assignments.filter(assignment => {
    if (currentProfile?.role === 'teacher') {
      const course = courses.find(c => c._id === assignment.course_id)
      return course?.teacher_id === user?.userId
    } else {
      // Student view - only show assignments from enrolled courses
      const status = getAssignmentStatus(assignment)
      if (selectedTab === 'all') return true
      if (selectedTab === 'pending') return status === 'pending' || status === 'overdue'
      if (selectedTab === 'completed') return status === 'submitted' || status === 'graded'
      if (selectedTab === 'graded') return status === 'graded'
      return true
    }
  })

  const handleCreateAssignment = async () => {
    if (!user || !currentProfile || currentProfile.role !== 'teacher') {
      toast.error('Only teachers can create assignments')
      return
    }

    if (!newAssignment.title || !newAssignment.description || !newAssignment.course_id) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      const assignmentData = {
        course_id: newAssignment.course_id,
        title: newAssignment.title,
        description: newAssignment.description,
        due_at: newAssignment.due_at || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        max_score: newAssignment.max_score,
        weight: newAssignment.weight,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      await lumi.entities.assignments.create(assignmentData)
      toast.success('Assignment created successfully!')
      setShowCreateModal(false)
      setNewAssignment({
        course_id: '',
        title: '',
        description: '',
        due_at: '',
        max_score: 100,
        weight: 1
      })
      fetchData()
    } catch (error) {
      console.error('Failed to create assignment:', error)
      toast.error('Failed to create assignment')
    }
  }

  const handleSubmitAssignment = async () => {
    if (!selectedAssignment || !user) return

    if (!submissionData.notes.trim()) {
      toast.error('Please add some notes for your submission')
      return
    }

    try {
      const submissionDataToSend = {
        assignment_id: selectedAssignment._id,
        student_id: user.userId,
        file_url: submissionData.file_url || undefined,
        notes: submissionData.notes,
        submitted_at: new Date().toISOString(),
        graded: false,
        late_submission: isOverdue(selectedAssignment.due_at)
      }

      await lumi.entities.submissions.create(submissionDataToSend)
      toast.success('Assignment submitted successfully!')
      setShowSubmissionModal(false)
      setSelectedAssignment(null)
      setSubmissionData({ notes: '', file_url: '' })
      fetchData()
    } catch (error) {
      console.error('Failed to submit assignment:', error)
      toast.error('Failed to submit assignment')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-600 bg-yellow-100'
      case 'submitted': return 'text-blue-600 bg-blue-100'
      case 'graded': return 'text-green-600 bg-green-100'
      case 'overdue': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock size={16} />
      case 'submitted': return <Upload size={16} />
      case 'graded': return <CheckCircle size={16} />
      case 'overdue': return <AlertCircle size={16} />
      default: return <FileText size={16} />
    }
  }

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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Assignments</h1>
            <p className="text-gray-600">
              {currentProfile?.role === 'teacher' 
                ? 'Manage assignments and view submissions'
                : 'View and submit your assignments'
              }
            </p>
          </div>
          
          {currentProfile?.role === 'teacher' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 md:mt-0 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus size={20} />
              <span>Create Assignment</span>
            </button>
          )}
        </div>

        {/* Tabs for Students */}
        {currentProfile?.role === 'student' && (
          <div className="bg-white rounded-lg shadow-sm p-2 mb-8">
            <div className="flex space-x-1">
              {[
                { key: 'all', label: 'All Assignments' },
                { key: 'pending', label: 'Pending' },
                { key: 'completed', label: 'Completed' },
                { key: 'graded', label: 'Graded' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setSelectedTab(tab.key as any)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    selectedTab === tab.key
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Assignments List */}
        <div className="space-y-4">
          {filteredAssignments.map((assignment, index) => {
            const submission = getSubmission(assignment._id)
            const grade = submission ? getGrade(submission._id) : null
            const status = getAssignmentStatus(assignment)

            return (
              <motion.div
                key={assignment._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-xl font-semibold text-gray-900">{assignment.title}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${getStatusColor(status)}`}>
                        {getStatusIcon(status)}
                        <span className="capitalize">{status}</span>
                      </span>
                    </div>
                    
                    <p className="text-gray-600 mb-3">{assignment.description}</p>
                    
                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <FileText size={16} />
                        <span>{getCourseName(assignment.course_id)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar size={16} />
                        <span>Due: {format(parseISO(assignment.due_at), 'MMM dd, yyyy HH:mm')}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span>Max Score: {assignment.max_score}</span>
                      </div>
                      {grade && (
                        <div className="flex items-center space-x-1 text-green-600 font-medium">
                          <span>Score: {grade.score}/{assignment.max_score}</span>
                        </div>
                      )}
                    </div>

                    {grade?.feedback && (
                      <div className="mt-3 p-3 bg-green-50 rounded-lg">
                        <p className="text-sm text-green-800">
                          <strong>Feedback:</strong> {grade.feedback}
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-4 md:mt-0 md:ml-6 flex flex-col space-y-2">
                    {currentProfile?.role === 'student' ? (
                      <>
                        {!submission ? (
                          <button
                            onClick={() => {
                              setSelectedAssignment(assignment)
                              setShowSubmissionModal(true)
                            }}
                            disabled={status === 'overdue'}
                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                              status === 'overdue'
                                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            {status === 'overdue' ? 'Overdue' : 'Submit'}
                          </button>
                        ) : (
                          <div className="text-center">
                            <div className="text-sm text-gray-500">
                              Submitted: {format(parseISO(submission.submitted_at), 'MMM dd, HH:mm')}
                            </div>
                            {submission.late_submission && (
                              <div className="text-xs text-red-500 mt-1">Late submission</div>
                            )}
                          </div>
                        )}
                        {assignment.attachment_url && (
                          <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center space-x-2">
                            <Download size={16} />
                            <span>Download</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="text-right">
                        <div className="text-sm text-gray-500">
                          Submissions: {submissions.filter(s => s.assignment_id === assignment._id).length}
                        </div>
                        <button className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                          View Submissions
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        {filteredAssignments.length === 0 && (
          <div className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No assignments found</h3>
            <p className="text-gray-600">
              {currentProfile?.role === 'teacher' 
                ? 'Create your first assignment to get started'
                : 'No assignments available at the moment'
              }
            </p>
          </div>
        )}
      </div>

      {/* Create Assignment Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Create New Assignment</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Course *
                </label>
                <select
                  value={newAssignment.course_id}
                  onChange={(e) => setNewAssignment({ ...newAssignment, course_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select a course</option>
                  {courses
                    .filter(course => course.teacher_id === user?.userId)
                    .map(course => (
                      <option key={course._id} value={course._id}>
                        {course.title}
                      </option>
                    ))
                  }
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assignment Title *
                </label>
                <input
                  type="text"
                  value={newAssignment.title}
                  onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter assignment title"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  value={newAssignment.description}
                  onChange={(e) => setNewAssignment({ ...newAssignment, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter assignment description"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date
                  </label>
                  <input
                    type="datetime-local"
                    value={newAssignment.due_at}
                    onChange={(e) => setNewAssignment({ ...newAssignment, due_at: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max Score
                  </label>
                  <input
                    type="number"
                    value={newAssignment.max_score}
                    onChange={(e) => setNewAssignment({ ...newAssignment, max_score: parseInt(e.target.value) || 100 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="1"
                  />
                </div>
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
                onClick={handleCreateAssignment}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Assignment Modal */}
      {showSubmissionModal && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Submit Assignment</h2>
            <h3 className="text-lg font-medium text-gray-700 mb-4">{selectedAssignment.title}</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  File URL (Optional)
                </label>
                <input
                  type="url"
                  value={submissionData.file_url}
                  onChange={(e) => setSubmissionData({ ...submissionData, file_url: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="https://example.com/your-file.pdf"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes *
                </label>
                <textarea
                  value={submissionData.notes}
                  onChange={(e) => setSubmissionData({ ...submissionData, notes: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add your submission notes, explanations, or comments"
                />
              </div>
            </div>
            
            <div className="flex space-x-4 mt-6">
              <button
                onClick={() => setShowSubmissionModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitAssignment}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Submit Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AssignmentsPage
