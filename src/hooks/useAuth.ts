
import { useState, useEffect } from 'react'
import { lumi } from '../lib/lumi'
import toast from 'react-hot-toast'

interface Profile {
  _id: string
  user_id: string
  register_number: string
  full_name: string
  role: 'student' | 'teacher'
  avatar_url?: string
  bio?: string
  created_at: string
  updated_at: string
}

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(lumi.auth.isAuthenticated)
  const [user, setUser] = useState(lumi.auth.user)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(false)

  // Create or fetch user profile
  const createOrFetchProfile = async (userId: string) => {
    try {
      // First, try to get existing profile
      const { list: existingProfiles } = await lumi.entities.profiles.list({
        filter: { user_id: userId }
      })

      if (existingProfiles && existingProfiles.length > 0) {
        setProfile(existingProfiles[0] as Profile)
        return existingProfiles[0]
      }

      // If no profile exists, check for pending profile data
      const pendingProfileData = localStorage.getItem('pendingProfile')
      if (pendingProfileData) {
        const { role, fullName, registerNumber } = JSON.parse(pendingProfileData)
        
        // Create new profile
        const newProfile = await lumi.entities.profiles.create({
          user_id: userId,
          register_number: registerNumber,
          full_name: fullName,
          role: role,
          avatar_url: '',
          bio: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })

        setProfile(newProfile as Profile)
        localStorage.removeItem('pendingProfile')
        toast.success(`Welcome, ${fullName}! Your ${role} account is ready.`)
        return newProfile
      }

      // If no pending data, create a default student profile
      const defaultProfile = await lumi.entities.profiles.create({
        user_id: userId,
        register_number: `U${Date.now()}`,
        full_name: 'User',
        role: 'student',
        avatar_url: '',
        bio: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })

      setProfile(defaultProfile as Profile)
      return defaultProfile
    } catch (error) {
      console.error('Failed to create/fetch profile:', error)
      toast.error('Failed to set up user profile')
    }
  }

  useEffect(() => {
    const unsubscribe = lumi.auth.onAuthChange(async ({ isAuthenticated, user }) => {
      setIsAuthenticated(isAuthenticated)
      setUser(user)
      
      if (isAuthenticated && user) {
        setLoading(true)
        await createOrFetchProfile(user.userId)
        setLoading(false)
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    // Initial load
    if (lumi.auth.isAuthenticated && lumi.auth.user) {
      setLoading(true)
      createOrFetchProfile(lumi.auth.user.userId).finally(() => setLoading(false))
    }

    return () => unsubscribe()
  }, [])

  const signIn = async () => {
    setLoading(true)
    try {
      await lumi.auth.signIn()
    } catch (error) {
      setLoading(false)
      throw error
    }
  }

  const signOut = () => {
    lumi.auth.signOut()
    setProfile(null)
  }

  return { 
    user, 
    profile,
    isAuthenticated, 
    loading, 
    signIn, 
    signOut 
  }
}
