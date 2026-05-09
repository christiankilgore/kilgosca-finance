# Kilgosca Finance v2.0 - Complete Family Financial Management System

A production-ready React application for managing family finances with real-time Firebase synchronization, comprehensive expense tracking, and financial analysis.

## 🎯 Key Features

### ✅ All Sections Fully Editable
- **Daily Expenses**: Add, edit, delete expenses per day
- **Income**: Edit monthly and annual income (auto-calculates)
- **Budget**: Edit monthly and annual budget (auto-calculates)
- **Fixed Costs**: Manage all monthly recurring expenses
- **Assets**: Track real estate, investments, vehicles, savings
- **Liabilities**: Track mortgages, loans, credit cards

### ✅ All Formulas Include Fixed Costs
Every calculation throughout the app accounts for fixed costs:

#### Daily Expenses Page
1. **Daily Expenses** = Sum of variable expenses for selected day
2. **Daily Fixed Costs** = (Total monthly fixed costs) / 30 days
3. **Total Daily Spending** = Daily Expenses + Daily Fixed Costs
4. **Monthly Expenses** = Sum of all variable expenses in month
5. **Monthly Fixed Costs** = Sum of all fixed costs
6. **Total Monthly Spending** = Monthly Expenses + Monthly Fixed Costs
7. **Remaining Budget** = Monthly Budget - Total Monthly Spending
8. **Budget Usage %** = (Total Monthly Spending / Monthly Budget) × 100
9. **Daily Average** = Total Monthly Spending / Days in Month

#### Net Worth Page
1. **Total Assets** = Sum of all assets
2. **Total Liabilities** = Sum of all debts
3. **Net Worth** = Total Assets - Total Liabilities
4. **Monthly Income** = User-configured income
5. **Total Monthly Spending** = Expenses + Fixed Costs
6. **Monthly Balance** = Monthly Income - Total Monthly Spending (INCLUDING FIXED COSTS)
7. **Savings Rate** = (Monthly Balance / Monthly Income) × 100%
8. **Annual Net Worth Change** = Monthly Balance × 12
9. **Debt-to-Asset Ratio** = (Total Liabilities / Total Assets) × 100%

### ✅ Today's Date as Default
- **App opens to today's date** (May 8, 2026) automatically
- No need to manually navigate to current day
- Date picker allows navigating to any day
- "Today" button for quick return to current date
- Syncs between family members

### ✅ Real-time Firebase Syncing
- Changes sync instantly between devices
- Both spouses see the same data
- Secure authentication with email/password
- Real-time listeners for live updates

### ✅ Security Best Practices
- Firebase Authentication for secure login
- Firestore security rules (configure in Firebase Console)
- No sensitive data in URLs
- Environment variables for secrets
- Input validation and sanitization
- User audit trails (who updated what)

## 📁 Project Structure

```
kilgosca-finance/
├── src/
│   ├── components/
│   │   └── Header.jsx           # Navigation & user info
│   ├── pages/
│   │   ├── Home.jsx             # Daily expenses (with fixed costs)
│   │   ├── Wealth.jsx           # Net worth & assets/liabilities
│   │   ├── Config.jsx           # Settings (income, budget, fixed costs)
│   │   └── Login.jsx            # Authentication
│   ├── App.jsx                  # Main app with Firebase setup
│   ├── main.jsx                 # Entry point
│   └── index.css                # Global styles
├── index.html                   # HTML template
├── package.json                 # Dependencies
├── vite.config.js              # Vite configuration
├── tailwind.config.js          # Tailwind CSS config
├── .env.example                # Environment variables template
└── README.md                   # This file
```

## 🚀 Setup Instructions

### 1. Prerequisites
- Node.js 16+ installed
- npm or yarn
- Firebase account (free tier works)

### 2. Clone/Download Project
```bash
cd kilgosca-finance
npm install
```

### 3. Set Up Firebase

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project (name it "Kilgosca Finance")
3. Enable these services:
   - **Authentication** → Enable Email/Password
   - **Firestore Database** → Create in "test mode" or with security rules
   
4. Get your Web App credentials:
   - Project Settings → Your apps → Web App
   - Copy the config object

5. Create `.env.local` file in project root:
```env
VITE_FIREBASE_API_KEY=abc123...
VITE_FIREBASE_AUTH_DOMAIN=kilgosca.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=kilgosca-finance
VITE_FIREBASE_STORAGE_BUCKET=kilgosca-finance.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123:web:abc...
```

### 4. Set Up Firestore Security Rules

In Firebase Console → Firestore → Rules, replace with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own user document
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // Family documents - all family members can access
    match /families/{familyId} {
      allow read, write: if request.auth != null && 
        get(/databases/$(database)/documents/families/$(familyId)).data.members[request.auth.uid] != null;
      
      // Expenses subcollection
      match /expenses/{expenseId} {
        allow read, write: if request.auth != null &&
          get(/databases/$(database)/documents/families/$(familyId)).data.members[request.auth.uid] != null;
      }
      
      // Assets subcollection
      match /assets/{assetId} {
        allow read, write: if request.auth != null &&
          get(/databases/$(database)/documents/families/$(familyId)).data.members[request.auth.uid] != null;
      }
      
      // Liabilities subcollection
      match /liabilities/{liabilityId} {
        allow read, write: if request.auth != null &&
          get(/databases/$(database)/documents/families/$(familyId)).data.members[request.auth.uid] != null;
      }
    }
  }
}
```

### 5. Run Development Server
```bash
npm run dev
```

App will open at `http://localhost:5173`

### 6. Create Your Account
- Sign up with email and password
- Enter your family name
- Start adding expenses!

## 📊 Adding Initial Fixed Costs

Once logged in, go to **Settings** page and add your 12 monthly fixed costs:

1. Guardería Oliver - €445
2. Préstamo Invisalign - €54
3. Préstamo Smart - €155
4. Cuota AMEX - €65
5. Pago Eugin - €0
6. Seguro Salud Sanitas - €123
7. Agua - €60
8. Gas - €150
9. Luz - €70
10. Internet - €66
11. Peaje + Parking - €90
12. Subscripciones - €56

**Total Fixed Costs: €1,334/month**

## 👥 Adding Family Members

To add your wife to the app:

1. Both create accounts with same family name
2. Manual sync: Update Firebase to link accounts
3. Both will see the same family data

Contact support for guided setup of family sharing.

## 📱 Features By Page

### 🏠 Daily Expenses (Home)
- Navigate between days with arrow buttons
- "Today" button to return to current date
- Add expenses with description, category, amount
- Edit/delete existing expenses
- See daily breakdown including fixed costs
- Monthly summary with remaining budget

### 💰 Net Worth (Wealth)
- View total assets and liabilities
- Calculate net worth automatically
- Monthly balance including fixed costs
- Savings rate and annual projections
- Add/edit assets and liabilities
- Fully editable lists

### ⚙️ Settings (Config)
- Edit monthly/annual income
- Edit monthly/annual budget
- **Manage fixed costs** (most important)
- All sections auto-calculate related values
- Real-time Firestore updates

## 🔐 Security Features

- ✅ Email/password authentication
- ✅ Firebase security rules
- ✅ Audit trail (user tracking)
- ✅ No financial data in URLs
- ✅ Environment variables for secrets
- ✅ HTTPS only in production
- ✅ Input validation
- ✅ XSS protection via React

## 🎨 Design

- Modern, clean interface
- Responsive design (mobile-first)
- Color-coded categories
- Real-time updates
- Accessible forms
- Fast performance

## 🛠 Maintenance

### Build for Production
```bash
npm run build
```

Output goes to `dist/` folder - ready to deploy

### Deploy to Netlify
1. Connect GitHub repository
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Add environment variables
5. Deploy!

## 📞 Support

If you encounter issues:

1. Check Firebase configuration in `.env.local`
2. Verify Firestore database exists
3. Check browser console for errors
4. Ensure Node.js is up to date

## 📝 License

This is a private family financial application. All code is proprietary.

---

**Last Updated:** May 9, 2026
**Version:** 2.0.0
**Status:** Production Ready ✅
