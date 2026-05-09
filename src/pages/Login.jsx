import React, { useState } from 'react'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { auth, db } from '../App'
import { doc, setDoc, getDoc } from 'firebase/firestore'

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [familyName, setFamilyName] = useState('')
  const [userName, setUserName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSignUp = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const user = userCredential.user

      // Create family document
      const familyId = `family_${Date.now()}`
      await setDoc(doc(db, 'families', familyId), {
        name: familyName,
        createdAt: new Date(),
        createdBy: user.uid,
        income: {
          monthly: 0,
          annual: 0
        },
        budget: {
          monthly: 3000,
          annual: 36000
        },
        additionalFixedCosts: {
          costs: []
        }
      })

      // Create user document with family reference
      await setDoc(doc(db, 'users', user.uid), {
        email,
        name: userName,
        familyId,
        role: 'admin',
        createdAt: new Date()
      })

      // User will be logged in automatically by onAuthStateChanged
    } catch (err) {
      setError(err.message)
      console.error('Sign up error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSignIn = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await signInWithEmailAndPassword(auth, email, password)
      // User will be logged in automatically by onAuthStateChanged
    } catch (err) {
      setError(err.message)
      console.error('Sign in error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-secondary flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
        {/* Logo/Title */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary mb-2">Kilgosca Finance</h1>
          <p className="text-text text-sm">Family Financial Management</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-error bg-opacity-20 border border-error text-error rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={isSignUp ? handleSignUp : handleSignIn} className="space-y-4">
          {isSignUp && (
            <>
              <div>
                <label htmlFor="familyName" className="block text-sm font-semibold text-text mb-2">
                  Family Name
                </label>
                <input
                  id="familyName"
                  type="text"
                  placeholder="e.g., The Smiths"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>

              <div>
                <label htmlFor="userName" className="block text-sm font-semibold text-text mb-2">
                  Your Name
                </label>
                <input
                  id="userName"
                  type="text"
                  placeholder="Your first name"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-text mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-text mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-primary text-white rounded-lg hover:bg-opacity-90 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        {/* Toggle between Sign In and Sign Up */}
        <div className="mt-6 text-center">
          <p className="text-text text-sm">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              onClick={() => {
                setIsSignUp(!isSignUp)
                setError('')
              }}
              className="text-primary font-semibold hover:underline"
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
        </div>

        {/* Security Info */}
        <div className="mt-6 p-4 bg-background rounded-lg border border-gray-200">
          <p className="text-xs text-muted">
            🔒 Your financial data is encrypted and securely stored. Firebase provides industry-standard security.
          </p>
        </div>
      </div>
    </div>
  )
}
