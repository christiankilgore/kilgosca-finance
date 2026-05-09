import React, { useState, useEffect } from 'react'
import { doc, updateDoc, getDoc } from 'firebase/firestore'
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react'

export default function Config({ familyData, user, db }) {
  const [income, setIncome] = useState({ monthly: '', annual: '' })
  const [budget, setBudget] = useState({ monthly: '', annual: '' })
  const [fixedCosts, setFixedCosts] = useState([])
  const [newCost, setNewCost] = useState({ name: '', amount: '' })
  const [editingId, setEditingId] = useState(null)
  const [editingData, setEditingData] = useState({})
  const [editingIncome, setEditingIncome] = useState(false)
  const [editingBudget, setEditingBudget] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saveMessage, setSaveMessage] = useState('')

  // Load config data
  useEffect(() => {
    if (!familyData) return

    setLoading(true)

    if (familyData.income) {
      setIncome({
        monthly: familyData.income.monthly || '',
        annual: familyData.income.annual || ''
      })
    }

    if (familyData.budget) {
      setBudget({
        monthly: familyData.budget.monthly || '',
        annual: familyData.budget.annual || ''
      })
    }

    if (familyData.additionalFixedCosts?.costs) {
      setFixedCosts(familyData.additionalFixedCosts.costs)
    }

    setLoading(false)
  }, [familyData])

  // Calculate annual from monthly or vice versa
  const handleIncomeMonthlyChange = (value) => {
    const monthlyVal = Number(value) || 0
    setIncome({
      monthly: value,
      annual: (monthlyVal * 12).toString()
    })
  }

  const handleIncomeAnnualChange = (value) => {
    const annualVal = Number(value) || 0
    setIncome({
      monthly: (annualVal / 12).toString(),
      annual: value
    })
  }

  const handleBudgetMonthlyChange = (value) => {
    const monthlyVal = Number(value) || 0
    setBudget({
      monthly: value,
      annual: (monthlyVal * 12).toString()
    })
  }

  const handleBudgetAnnualChange = (value) => {
    const annualVal = Number(value) || 0
    setBudget({
      monthly: (annualVal / 12).toString(),
      annual: value
    })
  }

  // Save income
  const handleSaveIncome = async () => {
    if (!familyData?.id || !income.monthly) {
      alert('Please enter a monthly income')
      return
    }

    try {
      const familyRef = doc(db, 'families', familyData.id)
      await updateDoc(familyRef, {
        income: {
          monthly: Number(income.monthly),
          annual: Number(income.annual),
          updatedAt: new Date(),
          updatedBy: user.uid
        }
      })
      setEditingIncome(false)
      setSaveMessage('Income saved successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error saving income:', error)
      alert('Error saving income. Please try again.')
    }
  }

  // Save budget
  const handleSaveBudget = async () => {
    if (!familyData?.id || !budget.monthly) {
      alert('Please enter a monthly budget')
      return
    }

    try {
      const familyRef = doc(db, 'families', familyData.id)
      await updateDoc(familyRef, {
        budget: {
          monthly: Number(budget.monthly),
          annual: Number(budget.annual),
          updatedAt: new Date(),
          updatedBy: user.uid
        }
      })
      setEditingBudget(false)
      setSaveMessage('Budget saved successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error saving budget:', error)
      alert('Error saving budget. Please try again.')
    }
  }

  // Add fixed cost
  const handleAddFixedCost = async (e) => {
    e.preventDefault()
    if (!newCost.name || newCost.amount === '' || !familyData?.id) {
      alert('Please enter a cost name and amount')
      return
    }

    try {
      const updatedCosts = [
        ...fixedCosts,
        {
          id: Math.max(...fixedCosts.map(c => c.id || 0), 0) + 1,
          name: newCost.name,
          amount: Number(newCost.amount)
        }
      ]

      const familyRef = doc(db, 'families', familyData.id)
      await updateDoc(familyRef, {
        additionalFixedCosts: {
          costs: updatedCosts,
          updatedAt: new Date(),
          updatedBy: user.uid
        }
      })

      setNewCost({ name: '', amount: '' })
      setSaveMessage('Fixed cost added successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error adding fixed cost:', error)
      alert('Error adding fixed cost. Please try again.')
    }
  }

  // Update fixed cost
  const handleUpdateFixedCost = async (id) => {
    if (!editingData.name || editingData.amount === '' || !familyData?.id) {
      alert('Please enter a cost name and amount')
      return
    }

    try {
      const updatedCosts = fixedCosts.map(cost =>
        cost.id === id
          ? {
              ...cost,
              name: editingData.name,
              amount: Number(editingData.amount)
            }
          : cost
      )

      const familyRef = doc(db, 'families', familyData.id)
      await updateDoc(familyRef, {
        additionalFixedCosts: {
          costs: updatedCosts,
          updatedAt: new Date(),
          updatedBy: user.uid
        }
      })

      setEditingId(null)
      setEditingData({})
      setSaveMessage('Fixed cost updated successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error updating fixed cost:', error)
      alert('Error updating fixed cost. Please try again.')
    }
  }

  // Delete fixed cost
  const handleDeleteFixedCost = async (id) => {
    if (!confirm('Are you sure you want to delete this fixed cost?')) return

    try {
      const updatedCosts = fixedCosts.filter(cost => cost.id !== id)

      const familyRef = doc(db, 'families', familyData.id)
      await updateDoc(familyRef, {
        additionalFixedCosts: {
          costs: updatedCosts,
          updatedAt: new Date(),
          updatedBy: user.uid
        }
      })

      setSaveMessage('Fixed cost deleted successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error deleting fixed cost:', error)
      alert('Error deleting fixed cost. Please try again.')
    }
  }

  // Calculate total fixed costs
  const getTotalFixedCosts = () => {
    return fixedCosts.reduce((sum, cost) => sum + (Number(cost.amount) || 0), 0)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-text">Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {saveMessage && (
        <div className="mb-4 p-4 bg-success bg-opacity-20 border border-success text-success rounded-lg">
          {saveMessage}
        </div>
      )}

      {/* Income Configuration */}
      <div className="bg-surface rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-text">Monthly Income (Editable)</h3>
          {!editingIncome && (
            <button
              onClick={() => setEditingIncome(true)}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
            >
              <Edit2 size={18} /> Edit
            </button>
          )}
        </div>

        {editingIncome ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text mb-2">Monthly Income (€)</label>
              <input
                type="number"
                value={income.monthly}
                onChange={(e) => handleIncomeMonthlyChange(e.target.value)}
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-text mb-2">Annual Income (€)</label>
              <input
                type="number"
                value={income.annual}
                onChange={(e) => handleIncomeAnnualChange(e.target.value)}
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                disabled
                title="Auto-calculated from monthly income"
              />
              <p className="text-xs text-muted mt-1">Auto-calculated from monthly income</p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleSaveIncome}
                className="px-6 py-2 bg-success text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
              >
                <Check size={18} /> Save
              </button>
              <button
                onClick={() => {
                  setEditingIncome(false)
                  setIncome({
                    monthly: familyData.income?.monthly || '',
                    annual: familyData.income?.annual || ''
                  })
                }}
                className="px-6 py-2 bg-error text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
              >
                <X size={18} /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted mb-2">Monthly Income</p>
              <p className="text-3xl font-bold text-success">€{Number(income.monthly).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-muted mb-2">Annual Income</p>
              <p className="text-3xl font-bold text-success">€{Number(income.annual).toFixed(2)}</p>
            </div>
          </div>
        )}
      </div>

      {/* Budget Configuration */}
      <div className="bg-surface rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-text">Monthly Budget (Editable)</h3>
          {!editingBudget && (
            <button
              onClick={() => setEditingBudget(true)}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
            >
              <Edit2 size={18} /> Edit
            </button>
          )}
        </div>

        {editingBudget ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text mb-2">Monthly Budget (€)</label>
              <input
                type="number"
                value={budget.monthly}
                onChange={(e) => handleBudgetMonthlyChange(e.target.value)}
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-text mb-2">Annual Budget (€)</label>
              <input
                type="number"
                value={budget.annual}
                onChange={(e) => handleBudgetAnnualChange(e.target.value)}
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                disabled
                title="Auto-calculated from monthly budget"
              />
              <p className="text-xs text-muted mt-1">Auto-calculated from monthly budget</p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleSaveBudget}
                className="px-6 py-2 bg-success text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
              >
                <Check size={18} /> Save
              </button>
              <button
                onClick={() => {
                  setEditingBudget(false)
                  setBudget({
                    monthly: familyData.budget?.monthly || '',
                    annual: familyData.budget?.annual || ''
                  })
                }}
                className="px-6 py-2 bg-error text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
              >
                <X size={18} /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted mb-2">Monthly Budget</p>
              <p className="text-3xl font-bold text-primary">€{Number(budget.monthly).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-muted mb-2">Annual Budget</p>
              <p className="text-3xl font-bold text-primary">€{Number(budget.annual).toFixed(2)}</p>
            </div>
          </div>
        )}
      </div>

      {/* Fixed Costs Configuration - CRITICAL SECTION */}
      <div className="bg-surface rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-text mb-2">Monthly Fixed Costs (Editable)</h3>
        <p className="text-sm text-muted mb-4">These costs are included in all financial calculations throughout the app</p>

        {/* Summary */}
        <div className="mb-6 p-4 bg-background rounded-lg border-l-4 border-warning">
          <p className="text-sm text-muted mb-1">Total Monthly Fixed Costs</p>
          <p className="text-2xl font-bold text-warning">€{getTotalFixedCosts().toFixed(2)}</p>
          <p className="text-xs text-muted mt-1">This amount is subtracted from your monthly income</p>
        </div>

        {/* Add New Cost */}
        <form onSubmit={handleAddFixedCost} className="flex gap-2 flex-wrap mb-6 p-4 bg-background rounded-lg">
          <input
            type="text"
            placeholder="Cost name (e.g., Rent, Insurance, etc.)"
            value={newCost.name}
            onChange={(e) => setNewCost({ ...newCost, name: e.target.value })}
            className="flex-1 min-w-48 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            required
          />
          <input
            type="number"
            placeholder="Amount (€)"
            value={newCost.amount}
            onChange={(e) => setNewCost({ ...newCost, amount: e.target.value })}
            step="0.01"
            className="w-32 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            required
          />
          <button
            type="submit"
            className="px-6 py-2 bg-success text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
          >
            <Plus size={18} /> Add Cost
          </button>
        </form>

        {/* Fixed Costs List */}
        <div className="space-y-2">
          {fixedCosts.length === 0 ? (
            <p className="text-center text-muted py-8">No fixed costs configured yet</p>
          ) : (
            fixedCosts.map((cost) => (
              <div key={cost.id} className="flex items-center justify-between bg-background p-4 rounded-lg hover:bg-gray-100 transition">
                {editingId === cost.id ? (
                  <div className="flex gap-2 flex-1">
                    <input
                      type="text"
                      value={editingData.name}
                      onChange={(e) => setEditingData({ ...editingData, name: e.target.value })}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <input
                      type="number"
                      value={editingData.amount}
                      onChange={(e) => setEditingData({ ...editingData, amount: e.target.value })}
                      step="0.01"
                      className="w-32 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                ) : (
                  <div className="flex-1">
                    <p className="font-semibold text-text">{cost.name}</p>
                  </div>
                )}

                <div className="flex items-center gap-4">
                  {editingId === cost.id ? (
                    <>
                      <p className="text-lg font-bold text-warning min-w-24 text-right">€{editingData.amount}</p>
                      <button
                        onClick={() => handleUpdateFixedCost(cost.id)}
                        className="p-2 text-success hover:bg-success hover:bg-opacity-10 rounded transition"
                        title="Save"
                      >
                        <Check size={18} />
                      </button>
                      <button
                        onClick={() => {
                          setEditingId(null)
                          setEditingData({})
                        }}
                        className="p-2 text-error hover:bg-error hover:bg-opacity-10 rounded transition"
                        title="Cancel"
                      >
                        <X size={18} />
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-bold text-warning min-w-24 text-right">€{Number(cost.amount).toFixed(2)}</p>
                      <button
                        onClick={() => {
                          setEditingId(cost.id)
                          setEditingData({ ...cost })
                        }}
                        className="p-2 text-secondary hover:bg-secondary hover:bg-opacity-10 rounded transition"
                        title="Edit"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDeleteFixedCost(cost.id)}
                        className="p-2 text-error hover:bg-error hover:bg-opacity-10 rounded transition"
                        title="Delete"
                      >
                        <Trash2 size={18} />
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
  )
}
