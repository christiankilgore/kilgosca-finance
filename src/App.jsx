import React, { useState, useEffect } from 'react'
import { initializeApp } from 'firebase/app'
import { getFirestore, collection, query, where, onSnapshot, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth'
import Login from './pages/Login'
import Home from './pages/Home'
import Wealth from './pages/Wealth'
import Config from './pages/Config'
import Header from './components/Header'

// Firebase Configuration - SECURITY: Use environment variables in production
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)
const auth = getAuth(app)

export default function App() {
  const [user, setUser] = useState(null)
  const [currentPage, setCurrentPage] = useState('home')
  const [familyData, setFamilyData] = useState(null)
  const [loading, setLoading] = useState(true)

  // Get today's date at startup - SECURITY & UX REQUIREMENT
  const getTodayDate = () => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), today.getDate())
  }

  // Monitor authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser)
        // Load family data on login
        loadFamilyData(currentUser.uid)
      } else {
        setUser(null)
        setFamilyData(null)
        setCurrentPage('login')
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  // Load family data from Firestore
  const loadFamilyData = async (userId) => {
    try {
      // Get user's family ID
      const userDocRef = doc(db, 'users', userId)
      const userDoc = await getDoc(userDocRef)

      if (userDoc.exists()) {
        const familyId = userDoc.data().familyId
        const familyDocRef = doc(db, 'families', familyId)

        // Real-time listener for family data
        const unsubscribe = onSnapshot(familyDocRef, (snapshot) => {
          if (snapshot.exists()) {
            setFamilyData({
              id: familyId,
              ...snapshot.data()
            })
          }
        })

        return unsubscribe
      }
    } catch (error) {
      console.error('Error loading family data:', error)
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
      setUser(null)
      setCurrentPage('login')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-text">Loading Kilgosca Finance...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Login />
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        user={user}
        onLogout={handleLogout}
      />

      <main className="pt-20">
        {currentPage === 'home' && <Home familyData={familyData} user={user} getTodayDate={getTodayDate} />}
        {currentPage === 'wealth' && <Wealth familyData={familyData} user={user} />}
        {currentPage === 'config' && <Config familyData={familyData} user={user} db={db} />}
      </main>
    </div>
  )
}

export { db, auth }
