
import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {Award, Trophy, Star, Target, Zap, Crown, Medal, Gift} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { lumi } from '../lib/lumi'

interface Badge {
  _id: string
  user_id: string
  badge_type: string
  course_id?: string
  description: string
  awarded_at: string
}

interface LeaderboardEntry {
  _id: string
  user_id: string
  points: number
  course_id?: string
  source: string
  updated_at: string
}

interface Profile {
  _id: string
  user_id: string
  full_name: string
  role: string
  avatar_url?: string
}

interface Course {
  _id: string
  title: string
}

const badgeTypes = {
  top_scorer: {
    icon: Trophy,
    color: 'bg-yellow-500',
    title: 'Top Scorer',
    description: 'Achieved highest score in a course'
  },
  course_complete: {
    icon: Award,
    color: 'bg-blue-500',
    title: 'Course Complete',
    description: 'Successfully completed a course'
  },
  consistent_learner: {
    icon: Target,
    color: 'bg-green-500',
    title: 'Consistent Learner',
    description: 'Maintained consistent learning activity'
  },
  fast_finisher: {
    icon: Zap,
    color: 'bg-purple-500',
    title: 'Fast Finisher',
    description: 'Completed assignments quickly'
  },
  helpful_peer: {
    icon: Star,
    color: 'bg-pink-500',
    title: 'Helpful Peer',
    description: 'Actively helped other students'
  },
  quiz_master: {
    icon: Medal,
    color: 'bg-indigo-500',
    title: 'Quiz Master',
    description: 'Excelled in quiz performance'
  }
}

export const BadgesPage: React.FC = () => {
  const { user } = useAuth()
  const [badges, setBadges] = useState<Badge[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTab, setSelectedTab] = useState<'badges' | 'leaderboard'>('badges')

  const fetchData = useCallback(async () => {
    try {
      const [badgesResult, pointsResult, profilesResult, coursesResult] = await Promise.all([
        lumi.entities.badges.list({}),
        lumi.entities.leaderboard_points.list({}),
        lumi.entities.profiles.list({}),
        lumi.entities.courses.list({})
      ])

      setBadges(badgesResult.list || [])
      setLeaderboard(pointsResult.list || [])
      setProfiles(profilesResult.list || [])
      setCourses(coursesResult.list || [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const userBadges = badges.filter(badge => badge.user_id === user?.userId)
  
  const getProfile = useCallback((userId: string) => {
    return profiles.find(p => p.user_id === userId)
  }, [profiles])

  const getCourse = useCallback((courseId: string) => {
    return courses.find(c => c._id === courseId)
  }, [courses])

  const getUserTotalPoints = useCallback((userId: string) => {
    return leaderboard
      .filter(entry => entry.user_id === userId)
      .reduce((total, entry) => total + entry.points, 0)
  }, [leaderboard])

  const topUsers = profiles
    .map(profile => ({
      ...profile,
      totalPoints: getUserTotalPoints(profile.user_id),
      badgeCount: badges.filter(b => b.user_id === profile.user_id).length
    }))
    .filter(user => user.totalPoints > 0)
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .slice(0, 10)

  const userRank = topUsers.findIndex(u => u.user_id === user?.userId) + 1

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Achievements & Leaderboard</h1>
          <p className="text-gray-600">Track your progress and see how you rank among peers</p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm p-2 mb-8">
          <div className="flex space-x-1">
            {[
              { key: 'badges', label: 'My Badges', icon: Award },
              { key: 'leaderboard', label: 'Leaderboard', icon: Trophy }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setSelectedTab(tab.key as any)}
                className={`flex-1 flex items-center justify-center space-x-2 px-4 py-3 rounded-md text-sm font-medium transition-colors ${
                  selectedTab === tab.key
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon size={20} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {selectedTab === 'badges' ? (
          <div>
            {/* User Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl shadow-sm p-6 text-center"
              >
                <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div className="text-2xl font-bold text-gray-900">{userBadges.length}</div>
                <div className="text-sm text-gray-600">Badges Earned</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-xl shadow-sm p-6 text-center"
              >
                <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <div className="text-2xl font-bold text-gray-900">{getUserTotalPoints(user?.userId || '')}</div>
                <div className="text-sm text-gray-600">Total Points</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-xl shadow-sm p-6 text-center"
              >
                <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Trophy className="w-6 h-6 text-white" />
                </div>
                <div className="text-2xl font-bold text-gray-900">#{userRank || '-'}</div>
                <div className="text-sm text-gray-600">Current Rank</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-xl shadow-sm p-6 text-center"
              >
                <div className="w-12 h-12 bg-yellow-500 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Star className="w-6 h-6 text-white" />
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {Math.round((userBadges.length / Object.keys(badgeTypes).length) * 100)}%
                </div>
                <div className="text-sm text-gray-600">Progress</div>
              </motion.div>
            </div>

            {/* All Available Badges */}
            <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Badge Collection</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.entries(badgeTypes).map(([type, config], index) => {
                  const earnedBadge = userBadges.find(badge => badge.badge_type === type)
                  const isEarned = !!earnedBadge
                  
                  return (
                    <motion.div
                      key={type}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className={`relative p-6 rounded-xl border-2 transition-all ${
                        isEarned 
                          ? 'border-transparent bg-gradient-to-br from-yellow-50 to-yellow-100 shadow-lg' 
                          : 'border-gray-200 bg-gray-50'
                      }`}
                    >
                      {isEarned && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                          <Star className="w-4 h-4 text-white" />
                        </div>
                      )}
                      
                      <div className="text-center">
                        <div className={`w-16 h-16 ${isEarned ? config.color : 'bg-gray-300'} rounded-full flex items-center justify-center mx-auto mb-4 transition-all ${
                          isEarned ? 'shadow-lg' : ''
                        }`}>
                          <config.icon className={`w-8 h-8 ${isEarned ? 'text-white' : 'text-gray-500'}`} />
                        </div>
                        
                        <h3 className={`font-semibold mb-2 ${isEarned ? 'text-gray-900' : 'text-gray-500'}`}>
                          {config.title}
                        </h3>
                        <p className={`text-sm ${isEarned ? 'text-gray-700' : 'text-gray-400'}`}>
                          {config.description}
                        </p>
                        
                        {isEarned && earnedBadge && (
                          <div className="mt-3 text-xs text-green-600 font-medium">
                            Earned {new Date(earnedBadge.awarded_at).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </div>

            {/* Recent Badges */}
            {userBadges.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Recent Achievements</h2>
                <div className="space-y-4">
                  {userBadges
                    .sort((a, b) => new Date(b.awarded_at).getTime() - new Date(a.awarded_at).getTime())
                    .slice(0, 5)
                    .map((badge, index) => {
                      const config = badgeTypes[badge.badge_type as keyof typeof badgeTypes]
                      const course = badge.course_id ? getCourse(badge.course_id) : null
                      
                      return (
                        <motion.div
                          key={badge._id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-center space-x-4 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg"
                        >
                          <div className={`w-12 h-12 ${config?.color || 'bg-gray-500'} rounded-full flex items-center justify-center`}>
                            {config?.icon && <config.icon className="w-6 h-6 text-white" />}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{config?.title || badge.badge_type}</h4>
                            <p className="text-sm text-gray-600">{badge.description}</p>
                            {course && (
                              <p className="text-xs text-gray-500 mt-1">Course: {course.title}</p>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">
                            {new Date(badge.awarded_at).toLocaleDateString()}
                          </div>
                        </motion.div>
                      )
                    })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Top Performers</h2>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Trophy className="w-4 h-4" />
                <span>Based on total points earned</span>
              </div>
            </div>
            
            <div className="space-y-4">
              {topUsers.map((topUser, index) => {
                const isCurrentUser = topUser.user_id === user?.userId
                
                return (
                  <motion.div
                    key={topUser.user_id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`flex items-center space-x-4 p-4 rounded-lg transition-all ${
                      isCurrentUser 
                        ? 'bg-blue-50 border-2 border-blue-200' 
                        : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                        index === 0 ? 'bg-yellow-500 text-white' :
                        index === 1 ? 'bg-gray-400 text-white' :
                        index === 2 ? 'bg-amber-600 text-white' :
                        'bg-gray-200 text-gray-600'
                      }`}>
                        {index < 3 ? (
                          index === 0 ? <Crown className="w-4 h-4" /> :
                          index === 1 ? <Medal className="w-4 h-4" /> :
                          <Gift className="w-4 h-4" />
                        ) : (
                          index + 1
                        )}
                      </div>
                      <img
                        src={topUser.avatar_url || 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg'}
                        alt={topUser.full_name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className={`font-medium ${isCurrentUser ? 'text-blue-900' : 'text-gray-900'}`}>
                          {topUser.full_name}
                        </span>
                        {isCurrentUser && (
                          <span className="px-2 py-1 bg-blue-200 text-blue-800 text-xs font-medium rounded-full">
                            You
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>{topUser.totalPoints} points</span>
                        <span>{topUser.badgeCount} badges</span>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className={`text-lg font-bold ${isCurrentUser ? 'text-blue-600' : 'text-gray-900'}`}>
                        #{index + 1}
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
            
            {topUsers.length === 0 && (
              <div className="text-center py-12">
                <Trophy className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No rankings yet</h3>
                <p className="text-gray-600">Complete assignments and earn points to appear on the leaderboard</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default BadgesPage
