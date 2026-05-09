import React, { useState, useEffect } from 'react'
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, getDocs } from 'firebase/firestore'
import { db } from '../App'
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react'

export default function Home({ familyData, user, getTodayDate }) {
  const [selectedDate, setSelectedDate] = useState(getTodayDate())
  const [expenses, setExpenses] = useState([])
  const [formData, setFormData] = useState({ description: '', amount: '', category: 'food' })
  const [editingId, setEditingId] = useState(null)
  const [editingData, setEditingData] = useState({})
  const [monthlyData, setMonthlyData] = useState({})
  const [loading, setLoading] = useState(true)

  // FORMULA 1: Calculate total expenses for selected day
  const getTodayExpenses = () => {
    return expenses
      .filter(exp => new Date(exp.date).toDateString() === selectedDate.toDateString())
      .reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0)
  }

  // FORMULA 2: Calculate daily fixed costs (monthly fixed costs / 30 days)
  const getDailyFixedCosts = () => {
    if (!familyData?.additionalFixedCosts?.costs) return 0
    const totalMonthlyFixed = familyData.additionalFixedCosts.costs.reduce(
      (sum, cost) => sum + (Number(cost.amount) || 0),
      0
    )
    return totalMonthlyFixed / 30 // Distribute across 30 days
  }

  // FORMULA 3: Total daily spending (expenses + daily fixed costs)
  const getTotalDailySpending = () => {
    return getTodayExpenses() + getDailyFixedCosts()
  }

  // FORMULA 4: Calculate monthly expenses (from first to last day of month)
  const getMonthlyExpenses = () => {
    const year = selectedDate.getFullYear()
    const month = selectedDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    return expenses
      .filter(exp => {
        const expDate = new Date(exp.date)
        return expDate >= firstDay && expDate <= lastDay
      })
      .reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0)
  }

  // FORMULA 5: Total monthly spending (expenses + fixed costs)
  const getTotalMonthlySpending = () => {
    const monthlyFixed = familyData?.additionalFixedCosts?.costs
      ? familyData.additionalFixedCosts.costs.reduce((sum, cost) => sum + (Number(cost.amount) || 0), 0)
      : 0
    return getMonthlyExpenses() + monthlyFixed
  }

  // FORMULA 6: Remaining budget for the month
  const getRemainingBudget = () => {
    const monthlyBudget = Number(familyData?.budget?.monthly) || 0
    return monthlyBudget - getTotalMonthlySpending()
  }

  // FORMULA 7: Budget percentage used
  const getBudgetPercentage = () => {
    const monthlyBudget = Number(familyData?.budget?.monthly) || 0
    if (monthlyBudget === 0) return 0
    return Math.min((getTotalMonthlySpending() / monthlyBudget) * 100, 100)
  }

  // FORMULA 8: Daily average (monthly spending / days in month)
  const getDailyAverage = () => {
    const daysInMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0).getDate()
    return getTotalMonthlySpending() / daysInMonth
  }

  // Load expenses for the month
  useEffect(() => {
    if (!familyData?.id) return

    setLoading(true)
    const year = selectedDate.getFullYear()
    const month = selectedDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    const expensesRef = collection(db, 'families', familyData.id, 'expenses')
    const q = query(
      expensesRef,
      where('date', '>=', firstDay),
      where('date', '<=', lastDay)
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const expensesList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().date.toDate ? doc.data().date.toDate() : new Date(doc.data().date)
      }))
      setExpenses(expensesList)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [selectedDate, familyData?.id])

  // Add expense
  const handleAddExpense = async (e) => {
    e.preventDefault()
    if (!formData.description || !formData.amount || !familyData?.id) return

    try {
      const expensesRef = collection(db, 'families', familyData.id, 'expenses')
      await addDoc(expensesRef, {
        description: formData.description,
        amount: Number(formData.amount),
        category: formData.category,
        date: selectedDate,
        createdAt: new Date(),
        createdBy: user.uid
      })
      setFormData({ description: '', amount: '', category: 'food' })
    } catch (error) {
      console.error('Error adding expense:', error)
      alert('Error adding expense. Please try again.')
    }
  }

  // Update expense
  const handleUpdateExpense = async (id) => {
    if (!editingData.description || editingData.amount === '' || !familyData?.id) return

    try {
      const expenseRef = doc(db, 'families', familyData.id, 'expenses', id)
      await updateDoc(expenseRef, {
        description: editingData.description,
        amount: Number(editingData.amount),
        category: editingData.category,
        updatedAt: new Date(),
        updatedBy: user.uid
      })
      setEditingId(null)
      setEditingData({})
    } catch (error) {
      console.error('Error updating expense:', error)
      alert('Error updating expense. Please try again.')
    }
  }

  // Delete expense
  const handleDeleteExpense = async (id) => {
    if (!confirm('Are you sure you want to delete this expense?')) return

    try {
      const expenseRef = doc(db, 'families', familyData.id, 'expenses', id)
      await deleteDoc(expenseRef)
    } catch (error) {
      console.error('Error deleting expense:', error)
      alert('Error deleting expense. Please try again.')
    }
  }

  // Start editing
  const startEditing = (expense) => {
    setEditingId(expense.id)
    setEditingData({
      description: expense.description,
      amount: expense.amount,
      category: expense.category
    })
  }

  // Navigate dates
  const previousDay = () => {
    const newDate = new Date(selectedDate)
    newDate.setDate(newDate.getDate() - 1)
    setSelectedDate(newDate)
  }

  const nextDay = () => {
    const newDate = new Date(selectedDate)
    newDate.setDate(newDate.getDate() + 1)
    setSelectedDate(newDate)
  }

  const goToToday = () => {
    setSelectedDate(getTodayDate())
  }

  if (loading && expenses.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-text">Loading expenses...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Date Navigation */}
      <div className="bg-surface rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-text">Daily Expenses</h2>
          <button
            onClick={goToToday}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-opacity-90 transition"
          >
            Today
          </button>
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={previousDay}
            className="px-3 py-2 bg-secondary text-white rounded-lg hover:bg-opacity-90 transition"
          >
            ← Previous Day
          </button>

          <div className="text-center">
            <p className="text-lg font-semibold text-text">
              {selectedDate.toLocaleDateString('es-ES', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
            <p className="text-sm text-muted">
              {selectedDate.toDateString() === getTodayDate().toDateString() ? '(Today)' : ''}
            </p>
          </div>

          <button
            onClick={nextDay}
            className="px-3 py-2 bg-secondary text-white rounded-lg hover:bg-opacity-90 transition"
          >
            Next Day →
          </button>
        </div>
      </div>

      {/* Daily Summary with Fixed Costs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-surface rounded-lg shadow-md p-6">
          <p className="text-sm text-muted mb-2">Daily Expenses</p>
          <p className="text-3xl font-bold text-primary">€{getTodayExpenses().toFixed(2)}</p>
          <p className="text-xs text-muted mt-2">Variable expenses for this day</p>
        </div>

        <div className="bg-surface rounded-lg shadow-md p-6">
          <p className="text-sm text-muted mb-2">Daily Fixed Costs (allocated)</p>
          <p className="text-3xl font-bold text-warning">€{getDailyFixedCosts().toFixed(2)}</p>
          <p className="text-xs text-muted mt-2">Fixed costs divided by 30 days</p>
        </div>

        <div className="bg-surface rounded-lg shadow-md p-6 border-l-4 border-error">
          <p className="text-sm text-muted mb-2">Total Daily Spending</p>
          <p className="text-3xl font-bold text-error">€{getTotalDailySpending().toFixed(2)}</p>
          <p className="text-xs text-muted mt-2">Expenses + allocated fixed costs</p>
        </div>
      </div>

      {/* Monthly Summary */}
      <div className="bg-surface rounded-lg shadow-md p-6 mb-6">
        <h3 className="text-xl font-bold text-text mb-4">Monthly Summary (Including Fixed Costs)</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <p className="text-xs text-muted mb-1">Variable Expenses</p>
            <p className="text-xl font-bold text-primary">€{getMonthlyExpenses().toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">Fixed Costs</p>
            <p className="text-xl font-bold text-warning">
              €{(familyData?.additionalFixedCosts?.costs
                ? familyData.additionalFixedCosts.costs.reduce((sum, cost) => sum + (Number(cost.amount) || 0), 0)
                : 0).toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">Total Monthly</p>
            <p className="text-xl font-bold text-error">€{getTotalMonthlySpending().toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">Daily Average</p>
            <p className="text-xl font-bold text-text">€{getDailyAverage().toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted mb-1">Remaining Budget</p>
            <p className={`text-xl font-bold ${getRemainingBudget() >= 0 ? 'text-success' : 'text-error'}`}>
              €{getRemainingBudget().toFixed(2)}
            </p>
          </div>
        </div>

        {/* Budget Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between items-center mb-2">
            <p className="text-sm font-semibold text-text">Budget Usage</p>
            <p className="text-sm text-muted">{getBudgetPercentage().toFixed(1)}%</p>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className={`h-full transition-all ${
                getBudgetPercentage() < 70 ? 'bg-success' : getBudgetPercentage() < 90 ? 'bg-warning' : 'bg-error'
              }`}
              style={{ width: `${getBudgetPercentage()}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Expense Form */}
      <div className="bg-surface rounded-lg shadow-md p-6 mb-6">
        <h3 className="text-xl font-bold text-text mb-4">Add Expense for {selectedDate.toLocaleDateString('es-ES', { month: 'long', day: 'numeric' })}</h3>
        <form onSubmit={handleAddExpense} className="flex gap-3 flex-wrap">
          <input
            type="text"
            placeholder="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="flex-1 min-w-48 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            required
          />
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="food">Food</option>
            <option value="transport">Transport</option>
            <option value="utilities">Utilities</option>
            <option value="entertainment">Entertainment</option>
            <option value="other">Other</option>
          </select>
          <input
            type="number"
            placeholder="Amount (€)"
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
            step="0.01"
            className="w-28 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            required
          />
          <button
            type="submit"
            className="px-6 py-2 bg-success text-white rounded-lg hover:bg-opacity-90 transition flex items-center gap-2"
          >
            <Plus size={18} /> Add
          </button>
        </form>
      </div>

      {/* Expenses List */}
      <div className="bg-surface rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-text mb-4">
          Expenses for {selectedDate.toLocaleDateString('es-ES', { month: 'long', day: 'numeric' })}
        </h3>

        {expenses.length === 0 ? (
          <p className="text-center text-muted py-8">No expenses recorded for this day</p>
        ) : (
          <div className="space-y-2">
            {expenses.map((expense) => (
              <div key={expense.id} className="flex items-center justify-between bg-background p-4 rounded-lg hover:bg-gray-100 transition">
                {editingId === expense.id ? (
                  <div className="flex gap-2 flex-1">
                    <input
                      type="text"
                      value={editingData.description}
                      onChange={(e) => setEditingData({ ...editingData, description: e.target.value })}
                      className="flex-1 px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <select
                      value={editingData.category}
                      onChange={(e) => setEditingData({ ...editingData, category: e.target.value })}
                      className="px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="food">Food</option>
                      <option value="transport">Transport</option>
                      <option value="utilities">Utilities</option>
                      <option value="entertainment">Entertainment</option>
                      <option value="other">Other</option>
                    </select>
                    <input
                      type="number"
                      value={editingData.amount}
                      onChange={(e) => setEditingData({ ...editingData, amount: e.target.value })}
                      step="0.01"
                      className="w-24 px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                ) : (
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-secondary text-white text-xs rounded-full capitalize">
                        {expense.category}
                      </span>
                      <p className="font-semibold text-text">{expense.description}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-4">
                  {editingId === expense.id ? (
                    <>
                      <p className="text-lg font-bold text-primary min-w-20 text-right">€{editingData.amount}</p>
                      <button
                        onClick={() => handleUpdateExpense(expense.id)}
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
                      <p className="text-lg font-bold text-primary min-w-20 text-right">€{Number(expense.amount).toFixed(2)}</p>
                      <button
                        onClick={() => startEditing(expense)}
                        className="p-2 text-secondary hover:bg-secondary hover:bg-opacity-10 rounded transition"
                        title="Edit"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDeleteExpense(expense.id)}
                        className="p-2 text-error hover:bg-error hover:bg-opacity-10 rounded transition"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
