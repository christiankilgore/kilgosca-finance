import React, { useState, useEffect } from 'react'
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore'
import { db } from '../App'
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react'

export default function Wealth({ familyData, user }) {
  const [assets, setAssets] = useState([])
  const [liabilities, setLiabilities] = useState([])
  const [newAsset, setNewAsset] = useState({ name: '', value: '', category: 'real-estate' })
  const [newLiability, setNewLiability] = useState({ name: '', amount: '', category: 'mortgage' })
  const [editingAssetId, setEditingAssetId] = useState(null)
  const [editingAssetData, setEditingAssetData] = useState({})
  const [editingLiabilityId, setEditingLiabilityId] = useState(null)
  const [editingLiabilityData, setEditingLiabilityData] = useState({})
  const [loading, setLoading] = useState(true)

  // FORMULA 1: Total Assets
  const getTotalAssets = () => {
    return assets.reduce((sum, asset) => sum + (Number(asset.value) || 0), 0)
  }

  // FORMULA 2: Total Liabilities
  const getTotalLiabilities = () => {
    return liabilities.reduce((sum, liability) => sum + (Number(liability.amount) || 0), 0)
  }

  // FORMULA 3: Net Worth (Assets - Liabilities)
  const getNetWorth = () => {
    return getTotalAssets() - getTotalLiabilities()
  }

  // FORMULA 4: Monthly Income
  const getMonthlyIncome = () => {
    return Number(familyData?.income?.monthly) || 0
  }

  // FORMULA 5: Monthly expenses (variable + fixed)
  const getMonthlyExpenses = () => {
    // This will be calculated from Home page expenses
    return Number(familyData?.monthlyExpenses) || 0
  }

  // FORMULA 6: Total monthly spending (expenses + fixed costs)
  const getTotalMonthlySpending = () => {
    const monthlyFixed = familyData?.additionalFixedCosts?.costs
      ? familyData.additionalFixedCosts.costs.reduce((sum, cost) => sum + (Number(cost.amount) || 0), 0)
      : 0
    return getMonthlyExpenses() + monthlyFixed
  }

  // FORMULA 7: Monthly balance (income - total spending including fixed costs)
  const getMonthlyBalance = () => {
    return getMonthlyIncome() - getTotalMonthlySpending()
  }

  // FORMULA 8: Monthly savings rate
  const getSavingsRate = () => {
    if (getMonthlyIncome() === 0) return 0
    return (getMonthlyBalance() / getMonthlyIncome()) * 100
  }

  // FORMULA 9: Annual net worth change
  const getAnnualNetWorthChange = () => {
    return getMonthlyBalance() * 12
  }

  // FORMULA 10: Debt-to-asset ratio
  const getDebtToAssetRatio = () => {
    if (getTotalAssets() === 0) return 0
    return (getTotalLiabilities() / getTotalAssets()) * 100
  }

  // Load assets
  useEffect(() => {
    if (!familyData?.id) return

    const assetsRef = collection(db, 'families', familyData.id, 'assets')
    const unsubscribe = onSnapshot(assetsRef, (snapshot) => {
      const assetsList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      setAssets(assetsList)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [familyData?.id])

  // Load liabilities
  useEffect(() => {
    if (!familyData?.id) return

    const liabilitiesRef = collection(db, 'families', familyData.id, 'liabilities')
    const unsubscribe = onSnapshot(liabilitiesRef, (snapshot) => {
      const liabilitiesList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      setLiabilities(liabilitiesList)
    })

    return () => unsubscribe()
  }, [familyData?.id])

  // Add asset
  const handleAddAsset = async (e) => {
    e.preventDefault()
    if (!newAsset.name || !newAsset.value || !familyData?.id) return

    try {
      const assetsRef = collection(db, 'families', familyData.id, 'assets')
      await addDoc(assetsRef, {
        name: newAsset.name,
        value: Number(newAsset.value),
        category: newAsset.category,
        createdAt: new Date(),
        createdBy: user.uid
      })
      setNewAsset({ name: '', value: '', category: 'real-estate' })
    } catch (error) {
      console.error('Error adding asset:', error)
      alert('Error adding asset. Please try again.')
    }
  }

  // Update asset
  const handleUpdateAsset = async (id) => {
    if (!editingAssetData.name || editingAssetData.value === '' || !familyData?.id) return

    try {
      const assetRef = doc(db, 'families', familyData.id, 'assets', id)
      await updateDoc(assetRef, {
        name: editingAssetData.name,
        value: Number(editingAssetData.value),
        category: editingAssetData.category,
        updatedAt: new Date(),
        updatedBy: user.uid
      })
      setEditingAssetId(null)
      setEditingAssetData({})
    } catch (error) {
      console.error('Error updating asset:', error)
      alert('Error updating asset. Please try again.')
    }
  }

  // Delete asset
  const handleDeleteAsset = async (id) => {
    if (!confirm('Are you sure you want to delete this asset?')) return

    try {
      const assetRef = doc(db, 'families', familyData.id, 'assets', id)
      await deleteDoc(assetRef)
    } catch (error) {
      console.error('Error deleting asset:', error)
      alert('Error deleting asset. Please try again.')
    }
  }

  // Add liability
  const handleAddLiability = async (e) => {
    e.preventDefault()
    if (!newLiability.name || !newLiability.amount || !familyData?.id) return

    try {
      const liabilitiesRef = collection(db, 'families', familyData.id, 'liabilities')
      await addDoc(liabilitiesRef, {
        name: newLiability.name,
        amount: Number(newLiability.amount),
        category: newLiability.category,
        createdAt: new Date(),
        createdBy: user.uid
      })
      setNewLiability({ name: '', amount: '', category: 'mortgage' })
    } catch (error) {
      console.error('Error adding liability:', error)
      alert('Error adding liability. Please try again.')
    }
  }

  // Update liability
  const handleUpdateLiability = async (id) => {
    if (!editingLiabilityData.name || editingLiabilityData.amount === '' || !familyData?.id) return

    try {
      const liabilityRef = doc(db, 'families', familyData.id, 'liabilities', id)
      await updateDoc(liabilityRef, {
        name: editingLiabilityData.name,
        amount: Number(editingLiabilityData.amount),
        category: editingLiabilityData.category,
        updatedAt: new Date(),
        updatedBy: user.uid
      })
      setEditingLiabilityId(null)
      setEditingLiabilityData({})
    } catch (error) {
      console.error('Error updating liability:', error)
      alert('Error updating liability. Please try again.')
    }
  }

  // Delete liability
  const handleDeleteLiability = async (id) => {
    if (!confirm('Are you sure you want to delete this liability?')) return

    try {
      const liabilityRef = doc(db, 'families', familyData.id, 'liabilities', id)
      await deleteDoc(liabilityRef)
    } catch (error) {
      console.error('Error deleting liability:', error)
      alert('Error deleting liability. Please try again.')
    }
  }

  if (loading && assets.length === 0 && liabilities.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-text">Loading wealth data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Net Worth Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-surface rounded-lg shadow-md p-6">
          <p className="text-sm text-muted mb-2">Total Assets</p>
          <p className="text-3xl font-bold text-success">€{getTotalAssets().toFixed(2)}</p>
        </div>

        <div className="bg-surface rounded-lg shadow-md p-6">
          <p className="text-sm text-muted mb-2">Total Liabilities</p>
          <p className="text-3xl font-bold text-error">€{getTotalLiabilities().toFixed(2)}</p>
        </div>

        <div className={`bg-surface rounded-lg shadow-md p-6 border-l-4 ${getNetWorth() >= 0 ? 'border-success' : 'border-error'}`}>
          <p className="text-sm text-muted mb-2">Net Worth</p>
          <p className={`text-3xl font-bold ${getNetWorth() >= 0 ? 'text-success' : 'text-error'}`}>
            €{getNetWorth().toFixed(2)}
          </p>
        </div>

        <div className="bg-surface rounded-lg shadow-md p-6">
          <p className="text-sm text-muted mb-2">Debt-to-Asset Ratio</p>
          <p className="text-3xl font-bold text-primary">{getDebtToAssetRatio().toFixed(1)}%</p>
        </div>
      </div>

      {/* Monthly Financial Summary (Including Fixed Costs) */}
      <div className="bg-surface rounded-lg shadow-md p-6 mb-8">
        <h3 className="text-xl font-bold text-text mb-4">Monthly Financial Summary (Including Fixed Costs)</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <p className="text-xs text-muted mb-1">Monthly Income</p>
            <p className="text-xl font-bold text-success">€{getMonthlyIncome().toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">Total Monthly Spending</p>
            <p className="text-xl font-bold text-error">€{getTotalMonthlySpending().toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">Monthly Balance</p>
            <p className={`text-xl font-bold ${getMonthlyBalance() >= 0 ? 'text-success' : 'text-error'}`}>
              €{getMonthlyBalance().toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">Savings Rate</p>
            <p className={`text-xl font-bold ${getSavingsRate() >= 0 ? 'text-success' : 'text-error'}`}>
              {getSavingsRate().toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">Annual Net Worth Change</p>
            <p className={`text-xl font-bold ${getAnnualNetWorthChange() >= 0 ? 'text-success' : 'text-error'}`}>
              €{getAnnualNetWorthChange().toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Assets Section */}
        <div>
          <div className="bg-surface rounded-lg shadow-md p-6 mb-6">
            <h3 className="text-xl font-bold text-text mb-4">Assets (Editable)</h3>

            <form onSubmit={handleAddAsset} className="flex gap-2 flex-wrap mb-4">
              <input
                type="text"
                placeholder="Asset name"
                value={newAsset.name}
                onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
                className="flex-1 min-w-40 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                required
              />
              <select
                value={newAsset.category}
                onChange={(e) => setNewAsset({ ...newAsset, category: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              >
                <option value="real-estate">Real Estate</option>
                <option value="investment">Investment</option>
                <option value="vehicle">Vehicle</option>
                <option value="savings">Savings</option>
                <option value="other">Other</option>
              </select>
              <input
                type="number"
                placeholder="Value (€)"
                value={newAsset.value}
                onChange={(e) => setNewAsset({ ...newAsset, value: e.target.value })}
                step="0.01"
                className="w-28 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                required
              />
              <button
                type="submit"
                className="px-4 py-2 bg-success text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-1 text-sm"
              >
                <Plus size={16} /> Add
              </button>
            </form>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {assets.length === 0 ? (
                <p className="text-center text-muted py-4">No assets recorded</p>
              ) : (
                assets.map((asset) => (
                  <div key={asset.id} className="flex items-center justify-between bg-background p-3 rounded-lg text-sm">
                    {editingAssetId === asset.id ? (
                      <div className="flex gap-2 flex-1">
                        <input
                          type="text"
                          value={editingAssetData.name}
                          onChange={(e) => setEditingAssetData({ ...editingAssetData, name: e.target.value })}
                          className="flex-1 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary text-xs"
                        />
                        <input
                          type="number"
                          value={editingAssetData.value}
                          onChange={(e) => setEditingAssetData({ ...editingAssetData, value: e.target.value })}
                          step="0.01"
                          className="w-20 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary text-xs"
                        />
                      </div>
                    ) : (
                      <div className="flex-1">
                        <p className="font-semibold text-text">{asset.name}</p>
                        <p className="text-xs text-muted capitalize">{asset.category}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-3">
                      {editingAssetId === asset.id ? (
                        <>
                          <p className="font-bold text-success min-w-20 text-right text-xs">€{editingAssetData.value}</p>
                          <button
                            onClick={() => handleUpdateAsset(asset.id)}
                            className="p-1 text-success hover:bg-success hover:bg-opacity-10 rounded"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={() => {
                              setEditingAssetId(null)
                              setEditingAssetData({})
                            }}
                            className="p-1 text-error hover:bg-error hover:bg-opacity-10 rounded"
                          >
                            <X size={14} />
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="font-bold text-success min-w-20 text-right text-xs">€{Number(asset.value).toFixed(2)}</p>
                          <button
                            onClick={() => {
                              setEditingAssetId(asset.id)
                              setEditingAssetData({ ...asset })
                            }}
                            className="p-1 text-secondary hover:bg-secondary hover:bg-opacity-10 rounded"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteAsset(asset.id)}
                            className="p-1 text-error hover:bg-error hover:bg-opacity-10 rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Liabilities Section */}
        <div>
          <div className="bg-surface rounded-lg shadow-md p-6 mb-6">
            <h3 className="text-xl font-bold text-text mb-4">Liabilities (Editable)</h3>

            <form onSubmit={handleAddLiability} className="flex gap-2 flex-wrap mb-4">
              <input
                type="text"
                placeholder="Liability name"
                value={newLiability.name}
                onChange={(e) => setNewLiability({ ...newLiability, name: e.target.value })}
                className="flex-1 min-w-40 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                required
              />
              <select
                value={newLiability.category}
                onChange={(e) => setNewLiability({ ...newLiability, category: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              >
                <option value="mortgage">Mortgage</option>
                <option value="loan">Loan</option>
                <option value="credit-card">Credit Card</option>
                <option value="other">Other</option>
              </select>
              <input
                type="number"
                placeholder="Amount (€)"
                value={newLiability.amount}
                onChange={(e) => setNewLiability({ ...newLiability, amount: e.target.value })}
                step="0.01"
                className="w-28 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                required
              />
              <button
                type="submit"
                className="px-4 py-2 bg-success text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-1 text-sm"
              >
                <Plus size={16} /> Add
              </button>
            </form>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {liabilities.length === 0 ? (
                <p className="text-center text-muted py-4">No liabilities recorded</p>
              ) : (
                liabilities.map((liability) => (
                  <div key={liability.id} className="flex items-center justify-between bg-background p-3 rounded-lg text-sm">
                    {editingLiabilityId === liability.id ? (
                      <div className="flex gap-2 flex-1">
                        <input
                          type="text"
                          value={editingLiabilityData.name}
                          onChange={(e) => setEditingLiabilityData({ ...editingLiabilityData, name: e.target.value })}
                          className="flex-1 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary text-xs"
                        />
                        <input
                          type="number"
                          value={editingLiabilityData.amount}
                          onChange={(e) => setEditingLiabilityData({ ...editingLiabilityData, amount: e.target.value })}
                          step="0.01"
                          className="w-20 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary text-xs"
                        />
                      </div>
                    ) : (
                      <div className="flex-1">
                        <p className="font-semibold text-text">{liability.name}</p>
                        <p className="text-xs text-muted capitalize">{liability.category}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-3">
                      {editingLiabilityId === liability.id ? (
                        <>
                          <p className="font-bold text-error min-w-20 text-right text-xs">€{editingLiabilityData.amount}</p>
                          <button
                            onClick={() => handleUpdateLiability(liability.id)}
                            className="p-1 text-success hover:bg-success hover:bg-opacity-10 rounded"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={() => {
                              setEditingLiabilityId(null)
                              setEditingLiabilityData({})
                            }}
                            className="p-1 text-error hover:bg-error hover:bg-opacity-10 rounded"
                          >
                            <X size={14} />
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="font-bold text-error min-w-20 text-right text-xs">€{Number(liability.amount).toFixed(2)}</p>
                          <button
                            onClick={() => {
                              setEditingLiabilityId(liability.id)
                              setEditingLiabilityData({ ...liability })
                            }}
                            className="p-1 text-secondary hover:bg-secondary hover:bg-opacity-10 rounded"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteLiability(liability.id)}
                            className="p-1 text-error hover:bg-error hover:bg-opacity-10 rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
