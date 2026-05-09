import React, { useState, useEffect } from 'react'
import { initializeApp } from 'firebase/app'
import { getFirestore, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { getAuth, onAuthStateChanged, signOut, signInAnonymously } from 'firebase/auth'
import Home from './pages/Home'
import Wealth from './pages/Wealth'
import Config from './pages/Config'
import Header from './components/Header'

// Firebase Configuration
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

// Default family ID — personal app, no login needed
const DEFAULT_FAMILY_ID = 'family_001'

export default function App() {
    const [user, setUser] = useState(null)
    const [currentPage, setCurrentPage] = useState('home')
    const [familyData, setFamilyData] = useState(null)
    const [loading, setLoading] = useState(true)

  const getTodayDate = () => {
        const today = new Date()
        return new Date(today.getFullYear(), today.getMonth(), today.getDate())
  }

  // Auto sign-in anonymously — no login or password needed
  useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
                if (currentUser) {
                          setUser(currentUser)
                          loadFamilyData(currentUser.uid)
                } else {
                          try {
                                      await signInAnonymously(auth)
                                      // onAuthStateChanged fires again with the anonymous user
                          } catch (err) {
                                      console.error('Auto sign-in failed:', err)
                                      setLoading(false)
                          }
                }
        })
        return () => unsubscribe()
  }, [])

  // Load family data — falls back to DEFAULT_FAMILY_ID for anonymous users
  const loadFamilyData = async (userId) => {
        try {
                let familyId = DEFAULT_FAMILY_ID

          const userDocRef = doc(db, 'users', userId)
                const userDoc = await getDoc(userDocRef)
                if (userDoc.exists() && userDoc.data().familyId) {
                          familyId = userDoc.data().familyId
                }

          const familyDocRef = doc(db, 'families', familyId)
                const unsubFamilyData = onSnapshot(familyDocRef, (snapshot) => {
                          if (snapshot.exists()) {
                                      setFamilyData({ id: familyId, ...snapshot.data() })
                          }
                          setLoading(false)
                })

          return unsubFamilyData
        } catch (error) {
                console.error('Error loading family data:', error)
                setLoading(false)
        }
  }

  const handleLogout = async () => {
        try {
                await signOut(auth)
                await signInAnonymously(auth)
        } catch (error) {
                console.error('Logout error:', error)
        }
  }

  if (loading) {
        return (
                <div className="flex items-center justify-center h-screen bg-background">
                        <div className="text-center">
                                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>div>
                                  <p className="text-text">Loading Kilgosca Finance...</p>p>
                        </div>div>
                </div>div>
              )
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
                </main>main>
          </div>div>
        )
}

export { db, auth }
  </div>
