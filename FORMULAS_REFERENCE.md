# 📊 Kilgosca Finance - All Formulas Reference

**Complete list of every financial formula used in the app with fixed costs included.**

---

## 🏠 Daily Expenses Page (Home.jsx)

### Daily Calculations

#### 1. Daily Expenses
```
Daily Expenses = Sum of all variable expenses for selected day
Example: Groceries €50 + Gas €20 = €70
```

#### 2. Daily Fixed Costs (Allocated)
```
Daily Fixed Costs = Total Monthly Fixed Costs ÷ 30 days
Example: €1,334 ÷ 30 = €44.47 per day
Allocated automatically even if no expenses entered
```

#### 3. Total Daily Spending ⭐ INCLUDES FIXED COSTS
```
Total Daily Spending = Daily Expenses + Daily Fixed Costs
Example: €70 + €44.47 = €114.47
This is what you actually spend per day (both variable + fixed)
```

---

### Monthly Calculations

#### 4. Monthly Variable Expenses
```
Monthly Expenses = Sum of all expenses for the month
Example: Week 1 + Week 2 + Week 3 + Week 4 = €1,200
Calculated from transactions added in app
```

#### 5. Monthly Fixed Costs
```
Monthly Fixed Costs = Sum of all 12 fixed cost items
Example:
  Guardería Oliver: €445
  Préstamo Invisalign: €54
  Préstamo Smart: €155
  + 9 other items...
  Total: €1,334
These are configured in Settings
```

#### 6. Total Monthly Spending ⭐ INCLUDES FIXED COSTS
```
Total Monthly Spending = Monthly Expenses + Monthly Fixed Costs
Example: €1,200 + €1,334 = €2,534
This is your total monthly outflow
```

#### 7. Monthly Budget
```
Monthly Budget = User configured amount
Example: €3,000
Set in Settings → Income/Budget section
```

#### 8. Remaining Budget ⭐ INCLUDES FIXED COSTS
```
Remaining Budget = Monthly Budget - Total Monthly Spending
Example: €3,000 - €2,534 = €466
Shows how much budget you have left (accounting for fixed costs)
This is the accurate remaining amount
```

#### 9. Budget Usage Percentage ⭐ INCLUDES FIXED COSTS
```
Budget Usage % = (Total Monthly Spending ÷ Monthly Budget) × 100
Example: (€2,534 ÷ €3,000) × 100 = 84.5%
Shows percentage of budget used (including fixed costs)
```

#### 10. Daily Average ⭐ INCLUDES FIXED COSTS
```
Daily Average = Total Monthly Spending ÷ Days in Month
Example: €2,534 ÷ 30 = €84.47 per day
What you spend on average per day (including fixed costs)
```

---

## 💰 Net Worth Page (Wealth.jsx)

### Asset & Liability Summary

#### 11. Total Assets
```
Total Assets = Sum of all assets
Includes:
  - Real Estate (house, property)
  - Investments (stocks, bonds)
  - Vehicles (cars, motorcycles)
  - Savings (cash, accounts)
  - Other assets
```

#### 12. Total Liabilities
```
Total Liabilities = Sum of all debts/liabilities
Includes:
  - Mortgage
  - Personal loans
  - Credit card debt
  - Other liabilities
```

#### 13. Net Worth
```
Net Worth = Total Assets - Total Liabilities
Example: €500,000 - €200,000 = €300,000
Your actual wealth position
```

#### 14. Debt-to-Asset Ratio
```
Debt-to-Asset Ratio = (Total Liabilities ÷ Total Assets) × 100
Example: (€200,000 ÷ €500,000) × 100 = 40%
Shows what % of assets are financed by debt
```

---

### Monthly Income & Spending

#### 15. Monthly Income
```
Monthly Income = User configured amount
Example: €7,075
Set in Settings → Income section
```

#### 16. Monthly Expenses (Variable Only)
```
Monthly Expenses = Sum of all variable expenses added
Example: €1,200
Only includes groceries, gas, dining, etc.
Does NOT include fixed costs
```

#### 17. Monthly Fixed Costs
```
Monthly Fixed Costs = Sum of your 12 fixed cost items
Example: €1,334 (Guardería, loans, insurance, utilities, etc.)
Configured in Settings
```

#### 18. Total Monthly Spending ⭐ INCLUDES FIXED COSTS
```
Total Monthly Spending = Monthly Expenses + Monthly Fixed Costs
Example: €1,200 + €1,334 = €2,534
Your complete monthly outflow (both variable + fixed)
```

#### 19. Monthly Balance ⭐ INCLUDES FIXED COSTS
```
Monthly Balance = Monthly Income - Total Monthly Spending
Example: €7,075 - €2,534 = €4,541
Your monthly surplus/deficit (accounting for ALL costs including fixed)
This is what you actually save each month
```

#### 20. Savings Rate ⭐ INCLUDES FIXED COSTS
```
Savings Rate = (Monthly Balance ÷ Monthly Income) × 100
Example: (€4,541 ÷ €7,075) × 100 = 64.2%
Percentage of income you save (after all expenses including fixed)
```

#### 21. Annual Net Worth Change ⭐ INCLUDES FIXED COSTS
```
Annual Net Worth Change = Monthly Balance × 12
Example: €4,541 × 12 = €54,492
How much your wealth increases per year (based on savings)
```

---

## ⚙️ Settings Page (Config.jsx)

### User Configuration

#### 22. Monthly Income
```
Monthly Income = User enters amount
Auto-calculates: Annual = Monthly × 12
Used in all Net Worth calculations
```

#### 23. Monthly Budget
```
Monthly Budget = User enters amount
Auto-calculates: Annual = Monthly × 12
Used to calculate remaining budget and budget %
```

#### 24. Fixed Costs Array
```
Fixed Costs = [
  { id: 1, name: "Guardería Oliver", amount: 445 },
  { id: 2, name: "Préstamo Invisalign", amount: 54 },
  { id: 3, name: "Préstamo Smart", amount: 155 },
  { id: 4, name: "Cuota AMEX", amount: 65 },
  { id: 5, name: "Pago Eugin", amount: 0 },
  { id: 6, name: "Seguro Salud Sanitas", amount: 123 },
  { id: 7, name: "Agua", amount: 60 },
  { id: 8, name: "Gas", amount: 150 },
  { id: 9, name: "Luz", amount: 70 },
  { id: 10, name: "Internet", amount: 66 },
  { id: 11, name: "Peaje + Parking", amount: 90 },
  { id: 12, name: "Subscripciones", amount: 56 }
]
Total: €1,334 per month
Each item is editable
```

---

## 🔄 Data Flow Diagram

```
Fixed Costs (Configured in Settings)
         ↓
    €1,334/month
         ↓
    ├─→ Divided by 30 days
    │   ↓
    │   €44.47/day
    │   ↓
    │   Used in Daily Calculations
    │   (Daily Fixed Costs field)
    │
    └─→ Summed in Monthly Calculations
        ↓
        Total Monthly Spending
        ↓
        Budget Remaining
        Monthly Balance
        Savings Rate
        Annual Projections
```

---

## 💡 Key Points About Fixed Costs

### What Are Fixed Costs?
Monthly recurring expenses that don't change:
- Rent/Mortgage
- Insurance
- Loans
- Utilities
- Subscriptions
- Childcare

### How They're Used
✅ **Automatically included** in:
- Daily Fixed Costs allocation (€1,334 ÷ 30 = €44.47/day)
- Total Daily Spending calculation
- Total Monthly Spending calculation
- Monthly Balance (income - spending)
- Budget remaining calculation
- All financial projections

### Why This Matters
Without accounting for fixed costs, you'd have false optimism:
- "I spent only €70 today" (ignoring €44 in fixed costs)
- "I have €700 budget left" (ignoring that €1,334 is committed)
- Budget usage would appear much lower than reality

**With fixed costs included, all calculations are realistic and accurate.**

---

## 📈 Example Scenario

Your actual monthly situation:

```
INCOME
├─ Monthly Income: €7,075

SPENDING
├─ Variable Expenses
│  ├─ Groceries: €400
│  ├─ Gas: €150
│  ├─ Entertainment: €250
│  └─ Other: €400
│  Total Variable: €1,200
│
└─ Fixed Costs
   ├─ Guardería: €445
   ├─ Loans: €209 (Invisalign + Smart)
   ├─ Insurance: €123
   ├─ Utilities: €280 (Agua + Gas + Luz)
   ├─ Internet: €66
   ├─ Transport: €90
   ├─ Subscriptions: €56
   └─ Other: €65
   Total Fixed: €1,334

TOTALS
├─ Total Monthly Spending: €2,534 ← INCLUDES BOTH
├─ Monthly Balance: €4,541 ← What you actually save
└─ Savings Rate: 64.2% ← Based on realistic numbers

DAILY BREAKDOWN
├─ Variable Daily: €40
├─ Fixed Daily: €44.47
└─ Total Daily: €84.47
```

---

## ✅ Verification Checklist

When you add data, verify:

- [ ] Daily Expenses show variable spending only
- [ ] Daily Fixed Costs shows €44.47 (€1,334÷30)
- [ ] Total Daily Spending = Expenses + €44.47
- [ ] Monthly Spending includes both variable + fixed
- [ ] Remaining Budget accounts for fixed costs
- [ ] Budget % looks realistic (should be 60-80% typically)
- [ ] Monthly Balance is income minus EVERYTHING
- [ ] Savings Rate is calculated on realistic total
- [ ] Annual projections include fixed costs

All these ensure your financial picture is accurate.

---

## 🎯 Bottom Line

**Every financial metric in Kilgosca Finance automatically accounts for your €1,334 monthly fixed costs.**

You don't have to remember to subtract them manually.
You don't have to guess about your real available funds.
Every number reflects your complete financial reality.

**That's why having all formulas include fixed costs is critical.** ✅

---

**Last Updated:** May 9, 2026  
**Status:** Complete & Verified ✅
