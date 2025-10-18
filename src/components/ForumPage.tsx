
import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {MessageSquare, Plus, Reply, ThumbsUp, Clock, User, Search, Filter} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { lumi } from '../lib/lumi'
import toast from 'react-hot-toast'
import { format, parseISO } from 'date-fns'

interface ForumPost {
  _id: string
  course_id: string
  user_id: string
  content: string
  created_at: string
  parent_id?: string
  likes: number
  replies_count: number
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
  avatar_url?: string
}

export const ForumPage: React.FC = () => {
  const { user } = useAuth()
  const [posts, setPosts] = useState<ForumPost[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedCourse, setSelectedCourse] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [newPost, setNewPost] = useState({
    course_id: '',
    content: ''
  })
  const [replyContent, setReplyContent] = useState('')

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
      const [postsResult, coursesResult, profilesResult] = await Promise.all([
        lumi.entities.forum_posts.list({}),
        lumi.entities.courses.list({}),
        lumi.entities.profiles.list({})
      ])

      setPosts(postsResult.list || [])
      setCourses(coursesResult.list || [])
      setProfiles(profilesResult.list || [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to load forum data')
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

  const getProfile = useCallback((userId: string) => {
    return profiles.find(p => p.user_id === userId)
  }, [profiles])

  const getCourse = useCallback((courseId: string) => {
    return courses.find(c => c._id === courseId)
  }, [courses])

  const getPostReplies = useCallback((postId: string) => {
    return posts.filter(p => p.parent_id === postId)
  }, [posts])

  const handleCreatePost = async () => {
    if (!user || !newPost.content.trim()) {
      toast.error('Please enter post content')
      return
    }

    if (!newPost.course_id) {
      toast.error('Please select a course')
      return
    }

    try {
      const postData = {
        course_id: newPost.course_id,
        user_id: user.userId,
        content: newPost.content.trim(),
        created_at: new Date().toISOString(),
        likes: 0,
        replies_count: 0
      }

      await lumi.entities.forum_posts.create(postData)
      toast.success('Post created successfully!')
      setShowCreateModal(false)
      setNewPost({ course_id: '', content: '' })
      fetchData()
    } catch (error) {
      console.error('Failed to create post:', error)
      toast.error('Failed to create post')
    }
  }

  const handleReply = async (parentId: string) => {
    if (!user || !replyContent.trim()) {
      toast.error('Please enter reply content')
      return
    }

    const parentPost = posts.find(p => p._id === parentId)
    if (!parentPost) return

    try {
      const replyData = {
        course_id: parentPost.course_id,
        user_id: user.userId,
        content: replyContent.trim(),
        parent_id: parentId,
        created_at: new Date().toISOString(),
        likes: 0,
        replies_count: 0
      }

      await lumi.entities.forum_posts.create(replyData)
      toast.success('Reply posted successfully!')
      setReplyingTo(null)
      setReplyContent('')
      fetchData()
    } catch (error) {
      console.error('Failed to post reply:', error)
      toast.error('Failed to post reply')
    }
  }

  const filteredPosts = posts.filter(post => {
    // Only show top-level posts (not replies)
    if (post.parent_id) return false

    const matchesSearch = post.content.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCourse = selectedCourse === 'all' || post.course_id === selectedCourse
    
    return matchesSearch && matchesCourse
  })

  const enrolledCourses = courses.filter(course => {
    // Show all courses for teachers, only enrolled courses for students
    if (currentProfile?.role === 'teacher') {
      return course.teacher_id === user?.userId
    }
    // For students, you'd need to check enrollments - simplified for demo
    return true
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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Discussion Forum</h1>
            <p className="text-gray-600">Ask questions and discuss course topics with peers</p>
          </div>
          
          <button
            onClick={() => setShowCreateModal(true)}
            className="mt-4 md:mt-0 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Plus size={20} />
            <span>New Discussion</span>
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search discussions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter size={20} className="text-gray-400" />
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Courses</option>
                {enrolledCourses.map(course => (
                  <option key={course._id} value={course._id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Posts List */}
        <div className="space-y-6">
          {filteredPosts.map((post, index) => {
            const author = getProfile(post.user_id)
            const course = getCourse(post.course_id)
            const replies = getPostReplies(post._id)

            return (
              <motion.div
                key={post._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-lg shadow-sm p-6"
              >
                {/* Post Header */}
                <div className="flex items-start space-x-4 mb-4">
                  <img
                    src={author?.avatar_url || 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg'}
                    alt={author?.full_name || 'User'}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-medium text-gray-900">{author?.full_name || 'Unknown User'}</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        author?.role === 'teacher' 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {author?.role || 'student'}
                      </span>
                      <span className="text-sm text-gray-500">in {course?.title || 'Unknown Course'}</span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <Clock size={14} />
                        <span>{format(parseISO(post.created_at), 'MMM dd, yyyy HH:mm')}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MessageSquare size={14} />
                        <span>{replies.length} replies</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Post Content */}
                <div className="mb-4">
                  <p className="text-gray-700 whitespace-pre-wrap">{post.content}</p>
                </div>

                {/* Post Actions */}
                <div className="flex items-center space-x-4 pb-4 border-b border-gray-100">
                  <button className="flex items-center space-x-2 text-gray-500 hover:text-blue-600 transition-colors">
                    <ThumbsUp size={16} />
                    <span>{post.likes || 0}</span>
                  </button>
                  <button
                    onClick={() => setReplyingTo(replyingTo === post._id ? null : post._id)}
                    className="flex items-center space-x-2 text-gray-500 hover:text-blue-600 transition-colors"
                  >
                    <Reply size={16} />
                    <span>Reply</span>
                  </button>
                </div>

                {/* Reply Form */}
                {replyingTo === post._id && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    <textarea
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder="Write your reply..."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                    <div className="flex justify-end space-x-2 mt-3">
                      <button
                        onClick={() => setReplyingTo(null)}
                        className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleReply(post._id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Post Reply
                      </button>
                    </div>
                  </div>
                )}

                {/* Replies */}
                {replies.length > 0 && (
                  <div className="mt-4 space-y-4">
                    {replies.map(reply => {
                      const replyAuthor = getProfile(reply.user_id)
                      return (
                        <div key={reply._id} className="flex items-start space-x-3 pl-4 border-l-2 border-gray-200">
                          <img
                            src={replyAuthor?.avatar_url || 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg'}
                            alt={replyAuthor?.full_name || 'User'}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="font-medium text-gray-900 text-sm">
                                {replyAuthor?.full_name || 'Unknown User'}
                              </span>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                replyAuthor?.role === 'teacher' 
                                  ? 'bg-blue-100 text-blue-800' 
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {replyAuthor?.role || 'student'}
                              </span>
                              <span className="text-xs text-gray-500">
                                {format(parseISO(reply.created_at), 'MMM dd, HH:mm')}
                              </span>
                            </div>
                            <p className="text-gray-700 text-sm whitespace-pre-wrap">{reply.content}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>

        {filteredPosts.length === 0 && (
          <div className="text-center py-12">
            <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No discussions found</h3>
            <p className="text-gray-600">
              {searchTerm ? 'Try adjusting your search terms' : 'Start a new discussion to get the conversation going'}
            </p>
          </div>
        )}
      </div>

      {/* Create Post Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Start New Discussion</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Course *
                </label>
                <select
                  value={newPost.course_id}
                  onChange={(e) => setNewPost({ ...newPost, course_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select a course</option>
                  {enrolledCourses.map(course => (
                    <option key={course._id} value={course._id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Discussion Content *
                </label>
                <textarea
                  value={newPost.content}
                  onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Ask a question or start a discussion..."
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
                onClick={handleCreatePost}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Start Discussion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ForumPage
