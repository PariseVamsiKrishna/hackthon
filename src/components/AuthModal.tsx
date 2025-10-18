
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {X, Mail, User, GraduationCap, BookOpen, IdCard} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher'>('student')
  const [fullName, setFullName] = useState('')
  const [registerNumber, setRegisterNumber] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'role' | 'details' | 'signin'>('role')

  const handleRoleSelection = (role: 'student' | 'teacher') => {
    setSelectedRole(role)
    setStep('details')
  }

  const handleSignIn = async () => {
    if (!email.trim()) {
      toast.error('Please enter your email')
      return
    }

    if (step === 'details' && (!fullName.trim() || !registerNumber.trim())) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      // Store profile data for creation after sign in
      localStorage.setItem('pendingProfile', JSON.stringify({
        role: selectedRole,
        fullName: fullName.trim(),
        registerNumber: registerNumber.trim(),
        email: email.trim()
      }))
      
      await signIn()
      toast.success('Check your email for the login link!')
      onClose()
    } catch (error) {
      console.error('Sign in error:', error)
      toast.error('Failed to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const resetModal = () => {
    setStep('role')
    setEmail('')
    setFullName('')
    setRegisterNumber('')
    setSelectedRole('student')
  }

  const handleClose = () => {
    resetModal()
    onClose()
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={handleClose}
        />
        
        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
        >
          {/* Header */}
          <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold mb-2">
              {step === 'role' ? 'Choose Your Role' : step === 'details' ? 'Your Information' : 'Sign In'}
            </h2>
            <p className="text-blue-100">
              {step === 'role' 
                ? 'Are you here to learn or teach?' 
                : step === 'details'
                ? 'Tell us a bit about yourself'
                : 'We\'ll send you a magic link'
              }
            </p>
          </div>

          <div className="p-6">
            {step === 'role' && (
              <div className="space-y-4">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleRoleSelection('student')}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all group"
                >
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-blue-100 rounded-full group-hover:bg-blue-200 transition-colors">
                      <GraduationCap className="text-blue-600" size={24} />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-900">I'm a Student</h3>
                      <p className="text-sm text-gray-600">I want to learn and take courses</p>
                    </div>
                  </div>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleRoleSelection('teacher')}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all group"
                >
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-purple-100 rounded-full group-hover:bg-purple-200 transition-colors">
                      <BookOpen className="text-purple-600" size={24} />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-900">I'm a Teacher</h3>
                      <p className="text-sm text-gray-600">I want to create and manage courses</p>
                    </div>
                  </div>
                </motion.button>
              </div>
            )}

            {step === 'details' && (
              <div className="space-y-4">
                <div className="text-center mb-6">
                  <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full ${
                    selectedRole === 'teacher' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {selectedRole === 'teacher' ? <BookOpen size={16} /> : <GraduationCap size={16} />}
                    <span className="font-medium capitalize">{selectedRole}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Register Number *
                  </label>
                  <div className="relative">
                    <IdCard className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      value={registerNumber}
                      onChange={(e) => setRegisterNumber(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder={selectedRole === 'teacher' ? 'T2024001' : 'S2024001'}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter your full name"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div className="flex space-x-3 mt-6">
                  <button
                    onClick={() => setStep('role')}
                    className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleSignIn}
                    disabled={loading || !email.trim() || !fullName.trim() || !registerNumber.trim()}
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {loading ? 'Sending...' : 'Continue'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export default AuthModal
