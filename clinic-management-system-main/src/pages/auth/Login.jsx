import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaHospital, FaEnvelope, FaLock, FaEye, FaEyeSlash, FaArrowRight, FaStar, FaShieldHalved, FaUserDoctor, FaUserTie } from 'react-icons/fa6'
import { useAuth } from '../../hooks/useAuth'
import { fetchUserRoleFromFirestore } from '../../utils/authUtils'
import loginIllustration from '../../assets/login-illustration.svg'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [selectedRole, setSelectedRole] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedRole || !email || !password) {
      setError('Please fill in all fields and select your role.')
      return
    }
    
    setIsLoading(true)
    setError('')
    
         try {
       // Use Firebase authentication
       const user = await login(email, password)
       
       // Fetch the user's role from Firestore
       const userRole = await fetchUserRoleFromFirestore(user.uid)
       
       // Check if user's role matches selected role
       if (userRole === selectedRole) {
         // Redirect based on role
         if (selectedRole === 'doctor') {
           navigate('/doctor')
         } else if (selectedRole === 'receptionist') {
           navigate('/receptionist')
         }
       } else if (userRole) {
         setError(`Selected role does not match your account role. Your account is registered as: ${userRole}`)
         setIsLoading(false)
       } else {
         // If no role is found, redirect to doctor by default (fallback)
         navigate('/doctor')
       }
    } catch (error) {
      console.error('Login error:', error)
      // Handle specific Firebase errors
      let errorMessage = 'Failed to sign in. Please try again.'
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address.'
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password. Please try again.'
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Please enter a valid email address.'
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = 'This account has been disabled.'
      } else if (error.message.includes('No document to update')) {
        errorMessage = 'Account setup incomplete. Please contact support.'
      }
      
      setError(errorMessage)
      setIsLoading(false)
    }
  }

  return (
    <div className="app-bg antialiased relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-[28rem] h-[28rem] bg-emerald-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-16 -right-24 w-[30rem] h-[30rem] bg-sky-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-24 left-1/3 w-[26rem] h-[26rem] bg-indigo-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-5xl animate-enter">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Illustration / Brand panel */}
            <div className="hidden lg:flex card p-8 overflow-hidden relative bg-gradient-to-br from-white to-slate-50">
              <img
                src={loginIllustration}
                alt=""
                className="absolute -right-16 bottom-0 w-[120%] h-[120%] object-cover object-right opacity-25 mix-blend-multiply pointer-events-none select-none [mask-image:linear-gradient(to_top,black,transparent)]"
                aria-hidden="true"
              />

              <div className="relative z-10 flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-3 rounded-2xl bg-white/90 border border-slate-200 px-4 py-3 shadow-sm">
                    <div className="w-10 h-10 bg-slate-800 rounded-xl grid place-items-center">
                      <FaHospital className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold tracking-wide text-slate-900">Life Clinic</p>
                      <p className="text-xs text-slate-600">Clinic Management System</p>
                    </div>
                  </div>

                  <h1 className="mt-6 text-4xl font-bold tracking-tight">
                    Welcome back
                  </h1>
                  <p className="mt-3 text-slate-600 leading-relaxed max-w-md">
                    Sign in to manage appointments, prescriptions, tokens, and billing—all in one place.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-3 gap-3 text-xs text-slate-600">
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-3 shadow-sm">
                    <p className="font-semibold text-slate-900">Secure</p>
                    <p className="mt-1 text-slate-600">Role-based access</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-3 shadow-sm">
                    <p className="font-semibold text-slate-900">Fast</p>
                    <p className="mt-1 text-slate-600">Real-time updates</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-3 shadow-sm">
                    <p className="font-semibold text-slate-900">Modern</p>
                    <p className="mt-1 text-slate-600">Clean workflows</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Form panel */}
            <div className="card p-8 sm:p-10 flex flex-col h-full">
              {/* Header */}
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-800 rounded-2xl mb-5 shadow-sm">
                  <FaHospital className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                  Sign in
                </h1>
                <p className="text-base text-slate-600 leading-relaxed mt-2">
                  Access your dashboard securely
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6 flex-1 flex flex-col">
              <div className="space-y-6">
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
                        <FaUserTie className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-medium text-slate-900">Receptionist</span>
                    </div>
                  </button>
                </div>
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
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input input-with-icon !py-4"
                    required
                  />
                </div>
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
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input input-with-icon !py-4 !pr-12"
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
                
                {/* Forgot Password Link */}
                <div className="text-right">
                  <Link 
                    to="/forgot-password"
                    className="text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors duration-200 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="text-center text-rose-700 text-sm bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <button 
                type="submit"
                disabled={!selectedRole || !email || !password || isLoading}
                className="btn btn-primary w-full !py-4 !text-base shadow-lg shadow-black/20 hover:shadow-xl hover:shadow-black/30 transform hover:scale-[1.01] disabled:transform-none"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white/70 border-t-transparent rounded-full animate-spin"></div>
                    <span>Signing In...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center space-x-2">
                    <FaArrowRight className="w-5 h-5" />
                    <span>Sign In</span>
                    <FaStar className="w-4 h-4" />
                  </div>
                )}
              </button>
              </div>

              <div className="mt-8">
                {/* Divider */}
                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-4 bg-white text-slate-500">New to our team?</span>
                  </div>
                </div>

                {/* Sign Up Link */}
                <div className="text-center">
                  <Link 
                    to="/signup" 
                    className="btn btn-secondary w-full !py-3"
                  >
                    <FaShieldHalved className="w-4 h-4 mr-2" />
                    Create an account
                  </Link>
                </div>

                {/* Footer */}
                <div className="text-center mt-6">
                  <p className="text-sm text-slate-500">
                    Secure access to your healthcare workspace
                  </p>
                </div>
              </div>
              </form>
          </div>
        </div>
      </div>
    </div>
    </div>
  )
}
