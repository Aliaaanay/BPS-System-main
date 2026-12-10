📋 START HERE - LoginAuth White Box Testing Package

================================================================================
                            🎯 QUICK NAVIGATION
================================================================================

Anda memiliki 7 file penting untuk white box testing authentication:

┌─ 📚 DOKUMENTASI (Baca Dulu)
│  ├─ 1️⃣  README_WHITEBOX_TESTING.md      ← START HERE (Overview)
│  ├─ 2️⃣  FILE_STRUCTURE.md                ← Struktur lengkap
│  ├─ 3️⃣  LOGINAUTH_TESTING.md             ← Panduan teknis detail
│  └─ 4️⃣  MANUAL_TEST_CASES.md             ← Manual QA testing
│
├─ 💻 KODE (Gunakan)
│  ├─ 5️⃣  LoginAuth.jsx                    ← Component utama
│  ├─ 6️⃣  LoginAuth.test.jsx               ← 40+ test cases
│  ├─ 7️⃣  LoginAuth.testUtils.js           ← Testing helpers
│  └─ 8️⃣  LoginAuth.testUtils.examples.jsx ← Example test suites
│
└─ 📄 INI (Panduan Ini)
   └─ START_HERE.md                       ← Anda membaca ini sekarang


================================================================================
                          ⏱️  TIME ALLOCATION
================================================================================

Total waktu untuk complete setup: ~90 menit

1. Read Documentation              : 30 menit
   - README_WHITEBOX_TESTING       : 5 menit
   - LOGINAUTH_TESTING             : 15 menit
   - FILE_STRUCTURE                : 5 menit
   - MANUAL_TEST_CASES (overview)  : 5 menit

2. Setup & Installation            : 10 menit
   - Install dependencies
   - Configure Jest
   - Verify setup

3. Run Tests                        : 20 menit
   - Run automated tests
   - Generate coverage report
   - Review results

4. Manual Testing                  : 20 menit
   - Follow 3-5 manual test cases
   - Verify component behavior
   - Document findings

5. Integrate to App                : 10 menit
   - Add route
   - Test in browser
   - Verify integration


================================================================================
                       🚀 STEP-BY-STEP EXECUTION
================================================================================

STEP 1: UNDERSTAND STRUCTURE (10 menit)
────────────────────────────────────────
📖 Read: README_WHITEBOX_TESTING.md (file ini menjelaskan semuanya)
        Focus pada sections:
        - Quick Start
        - Component Highlights
        - Test Coverage

STEP 2: INSTALL DEPENDENCIES (5 menit)
──────────────────────────────────────
Terminal:
cd frontend
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event jest

STEP 3: CONFIGURE JEST (5 menit)
────────────────────────────────
File: frontend/package.json
Tambahkan (jika belum ada):
{
  "jest": {
    "testEnvironment": "jsdom",
    "setupFilesAfterEnv": ["<rootDir>/src/setupTests.js"]
  }
}

File: frontend/src/setupTests.js (create jika tidak ada)
import '@testing-library/jest-dom';

STEP 4: RUN TESTS (10 menit)
────────────────────────────
Terminal:
# Run semua tests
npm test LoginAuth

# Dengan coverage
npm test -- --coverage LoginAuth

# Watch mode
npm test -- --watch

✅ Expect: All 40+ tests PASS

STEP 5: MANUAL TESTING (30 menit)
─────────────────────────────────
📖 Read: MANUAL_TEST_CASES.md
Pilih 3-5 test cases dan jalankan:
1. Test Case 1: Validasi Input - Email Kosong
2. Test Case 3: Toggle Input Type
3. Test Case 6: Successful Login Flow
4. Test Case 7: Invalid Credentials

Jalankan di browser: http://localhost:5173/login-auth
(Pastikan app sudah running)

STEP 6: GENERATE COVERAGE REPORT (5 menit)
───────────────────────────────────────────
Terminal:
npm test -- --coverage --collectCoverageFrom="src/components/LoginAuth.jsx"

✅ Target: 95%+ coverage

STEP 7: INTEGRATION (10 menit)
──────────────────────────────
File: frontend/src/App.jsx atau MainApp.jsx

Tambahkan:
import LoginAuth from './components/LoginAuth';

Di dalam Routes:
<Route path="/login-auth" element={<LoginAuth />} />

Test: http://localhost:5173/login-auth


================================================================================
                         📚 FILES QUICK REFERENCE
================================================================================

1. README_WHITEBOX_TESTING.md
   ├─ What: Overview & quick start
   ├─ When: Mulai di sini
   ├─ Length: 250 lines
   └─ Key sections: Quick Start, Component Highlights, Usage

2. FILE_STRUCTURE.md
   ├─ What: Complete package overview
   ├─ When: Pahami struktur file & testing strategy
   ├─ Length: 400 lines
   └─ Key sections: Architecture, Test Coverage, Statistics

3. LOGINAUTH_TESTING.md
   ├─ What: Technical deep dive
   ├─ When: Butuh understanding yang mendalam
   ├─ Length: 400+ lines
   └─ Key sections: Setup, Methods Reference, Test Categories

4. MANUAL_TEST_CASES.md
   ├─ What: 15 manual test scenarios
   ├─ When: QA testing & verification
   ├─ Length: 500+ lines
   └─ Key sections: 15 detailed test cases dengan steps

5. LoginAuth.jsx
   ├─ What: Main React component (class-based)
   ├─ When: Pahami component implementation
   ├─ Length: 400+ lines
   └─ Key parts: Methods, state, render

6. LoginAuth.test.jsx
   ├─ What: 40+ unit tests dengan Jest
   ├─ When: Lihat contoh test cases
   ├─ Length: 350+ lines
   └─ Key parts: Test suites, mocking, assertions

7. LoginAuth.testUtils.js
   ├─ What: 20+ helper functions untuk testing
   ├─ When: Simplify testing code
   ├─ Length: 300+ lines
   └─ Key functions: Mocks, verifications, helpers

8. LoginAuth.testUtils.examples.jsx
   ├─ What: 8 example test suites dengan real patterns
   ├─ When: Belajar dari contoh
   ├─ Length: 400+ lines
   └─ Key patterns: Complete flows, edge cases


================================================================================
                       🧪 TESTING QUICK COMMANDS
================================================================================

# Basic test run
npm test LoginAuth

# Show all tests
npm test LoginAuth -- --verbose

# Run specific test
npm test LoginAuth -- -t "should validate empty input"

# Coverage report
npm test -- --coverage LoginAuth

# Watch mode (auto-rerun on changes)
npm test -- --watch

# Generate detailed coverage
npm test -- --coverage --collectCoverageFrom="src/components/LoginAuth.jsx" --coverage-provider=v8

# Run with no coverage
npm test -- --no-coverage

# Update snapshots (if any)
npm test -- -u

# Run in isolation
npm test LoginAuth -- --isolated


================================================================================
                         ✅ VERIFICATION CHECKLIST
================================================================================

Setup Verification:
├─ □ Node.js installed
├─ □ npm dependencies installed
├─ □ Jest configured
├─ □ setupTests.js created
└─ □ npm test LoginAuth runs successfully

Component Verification:
├─ □ LoginAuth.jsx dapat di-import
├─ □ Component renders tanpa error
├─ □ All data-testid attributes present
└─ □ Form inputs visible

Test Verification:
├─ □ LoginAuth.test.jsx runs
├─ □ 40+ tests pass
├─ □ Coverage > 95%
└─ □ No warnings in console

Manual Testing:
├─ □ Login-auth page accessible
├─ □ Email input works
├─ □ Phone toggle works
├─ □ Validation works
├─ □ API integration works
└─ □ Error handling works

Integration:
├─ □ Route added to App
├─ □ Component accessible at /login-auth
├─ □ No console errors
└─ □ Navigation works


================================================================================
                            💡 PRO TIPS
================================================================================

1. DEBUGGING
   - Gunakan component state display (bawah form)
   - DevTools → Network untuk see API calls
   - DevTools → Console untuk check localStorage

2. TESTING STRATEGY
   - Start dengan automated tests
   - Then do manual testing
   - Finally check integration

3. COMMON ISSUES
   - Module not found → npm install dependencies
   - Tests fail → Check mock setup in beforeEach
   - API errors → Verify backend running on :3000

4. OPTIMIZATION
   - Run --watch mode untuk faster feedback
   - Use testNamePattern untuk run specific tests
   - Review coverage untuk identify gaps


================================================================================
                        🎯 SUCCESS CRITERIA
================================================================================

✅ Component Created
   └─ LoginAuth.jsx exists dan can be imported

✅ Tests Pass
   └─ npm test LoginAuth → ALL PASS

✅ Coverage Target Met
   └─ 95%+ statement/branch/function/line coverage

✅ Manual Tests Executed
   └─ 5+ manual test cases verified

✅ Integration Complete
   └─ Route added, component accessible, no errors

✅ Documentation Reviewed
   └─ Understand component & testing approach


================================================================================
                          🚦 READY TO START?
================================================================================

1️⃣  Read README_WHITEBOX_TESTING.md (5 min)
2️⃣  Install dependencies (5 min)
3️⃣  Run npm test (5 min)
4️⃣  Review test results (5 min)
5️⃣  Do manual testing (20 min)
6️⃣  Add to routes (5 min)
7️⃣  Verify in browser (5 min)

Total: ~50 minutes for complete validation


================================================================================

Good luck! Mulai dengan membaca README_WHITEBOX_TESTING.md 🚀

Created: June 21, 2026
Status: ✅ Ready to Use
