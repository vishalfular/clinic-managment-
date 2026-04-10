import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { FaHospital, FaUserDoctor, FaBellConcierge, FaIdCard, FaEnvelope, FaLock, FaEye, FaEyeSlash, FaArrowRight, FaStar, FaShieldHalved, FaUserTie } from 'react-icons/fa6'
import { useAuth } from '../../hooks/useAuth'

export default function Signup() {
  const { role: initialRole } = useParams()
  const navigate = useNavigate()
  const { signup } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [selectedRole, setSelectedRole] = useState(initialRole || '')
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState({})
  
  const roleMeta = {
    doctor: { title: 'Doctor', icon: FaUserDoctor, description: 'Provide care with streamlined tools for appointments and records' },
    receptionist: { title: 'Receptionist', icon: FaBellConcierge, description: 'Coordinate patient intake, scheduling, and front-desk operations' }
  }

  const currentRole = roleMeta[selectedRole] || null
  const IconComponent = currentRole?.icon || FaHospital

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const validateForm = () => {
    const newErrors = {}
    
    if (!selectedRole) {
      newErrors.role = 'Please select a professional role'
    }
    
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }
    
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }
    
    setIsLoading(true)
    
    try {
      // Use Firebase authentication
      await signup(formData.email, formData.password, formData.fullName, selectedRole)
      
      // Redirect to verify email page with role and email data
      navigate('/verify-email', { 
        state: { 
          role: selectedRole, 
          email: formData.email,
          fullName: formData.fullName
        } 
      })
    } catch (error) {
      console.error('Signup error:', error)
      // Handle specific Firebase errors
      let errorMessage = 'Failed to create account. Please try again.'
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'An account with this email already exists.'
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password should be at least 6 characters long.'
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Please enter a valid email address.'
      }
      
      setErrors(prev => ({ ...prev, general: errorMessage }))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="app-bg antialiased">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Header */}
          <div className="text-center mb-8 animate-enter">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-800 rounded-2xl mb-5 shadow-sm">
              <IconComponent className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2">
              Create staff account
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              {currentRole ? `Register as a ${currentRole.title}` : 'Select your role to create your account.'}
            </p>
            {currentRole && (
              <p className="text-sm text-slate-400 mt-2">
                {currentRole.description}
              </p>
            )}
          </div>

          {/* Form Card */}
          <div className="card rounded-3xl p-8">
            <div className="mb-6">
              <Link
                to="/patient/appointment"
                className="btn btn-secondary w-full"
              >
                Book appointment as patient (no login required)
              </Link>
              <p className="mt-2 text-center text-xs text-slate-400">
                For patients booking from home. Staff accounts can be created below.
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Professional Role Selection */}
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-slate-700">
                  Professional Role
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedRole('doctor')}
                    className={`relative p-4 rounded-2xl border-2 transition-all duration-300 ${
                      selectedRole === 'doctor'
                        ? 'border-emerald-300 bg-emerald-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-2">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
                        selectedRole === 'doctor'
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        <FaUserDoctor className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-medium text-slate-900">Doctor</span>
                    </div>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setSelectedRole('receptionist')}
                    className={`relative p-4 rounded-2xl border-2 transition-all duration-300 ${
                      selectedRole === 'receptionist'
                        ? 'border-emerald-300 bg-emerald-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-2">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
                        selectedRole === 'receptionist'
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        <FaBellConcierge className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-medium text-slate-900">Receptionist</span>
                    </div>
                  </button>
                </div>
                {errors.role && (
                  <p className="text-sm text-rose-700">{errors.role}</p>
                )}
              </div>

              {/* Full Name Field */}
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-slate-700">
                  Full Name
                </label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors duration-200">
                    <FaIdCard className="w-4 h-4" />
                  </div>
                  <input 
                    type="text" 
                    name="fullName"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className={`input !py-4 !pl-12 ${errors.fullName ? '!border-rose-300 !bg-rose-50 focus:!ring-rose-500/15' : ''}`}
                    required
                  />
                </div>
                {errors.fullName && (
                  <p className="text-sm text-rose-700">{errors.fullName}</p>
                )}
              </div>

              {/* Email Field */}
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-slate-700">
                  Email Address
                </label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors duration-200">
                    <FaEnvelope className="w-4 h-4" />
                  </div>
                  <input 
                    type="email" 
                    name="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`input !py-4 !pl-12 ${errors.email ? '!border-rose-300 !bg-rose-50 focus:!ring-rose-500/15' : ''}`}
                    required
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-rose-700">{errors.email}</p>
                )}
              </div>

              {/* Password Field */}
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors duration-200">
                    <FaLock className="w-4 h-4" />
                  </div>
                  <input 
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`input !py-4 !pl-12 !pr-12 ${errors.password ? '!border-rose-300 !bg-rose-50 focus:!ring-rose-500/15' : ''}`}
                    required
                  />
                  <button 
                    type="button" 
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors duration-200"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <FaEyeSlash className="w-4 h-4" /> : <FaEye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-sm text-rose-700">{errors.password}</p>
                )}
                <p className="text-xs text-slate-500">Minimum 6 characters required</p>
              </div>

              {/* Confirm Password Field */}
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-slate-700">
                  Confirm Password
                </label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors duration-200">
                    <FaLock className="w-4 h-4" />
                  </div>
                  <input 
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className={`input !py-4 !pl-12 !pr-12 ${errors.confirmPassword ? '!border-rose-300 !bg-rose-50 focus:!ring-rose-500/15' : ''}`}
                    required
                  />
                  <button 
                    type="button" 
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors duration-200"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <FaEyeSlash className="w-4 h-4" /> : <FaEye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-sm text-rose-700">{errors.confirmPassword}</p>
                )}
              </div>

              {/* Submit Button */}
              <button 
                type="submit"
                disabled={isLoading}
                className="btn btn-primary w-full !py-4 !text-base"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white/70 border-t-transparent rounded-full animate-spin"></div>
                    <span>Creating Account...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center space-x-2">
                    <FaShieldHalved className="w-5 h-5" />
                    <span>Create Account</span>
                    <FaArrowRight className="w-4 h-4" />
                  </div>
                )}
              </button>

              {/* General Error Display */}
              {errors.general && (
                <div className="flex items-center p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
                  <FaStar className="w-4 h-4 mr-2" />
                  <span className="text-sm">{errors.general}</span>
                </div>
              )}
            </form>

            {/* Divider */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-slate-500">Already have an account?</span>
              </div>
            </div>

            {/* Sign In Link */}
            <div className="text-center">
              <Link 
                to="/login" 
                className="btn btn-secondary w-full !py-3"
              >
                <FaStar className="w-4 h-4 mr-2" />
                Sign in here
              </Link>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-8">
            <p className="text-sm text-slate-600">
              Join our healthcare team and make a difference
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}


