# LoginAuth Component - White Box Testing Documentation

## Overview
`LoginAuth.jsx` adalah komponen React yang dirancang khusus untuk **white box testing** pada fitur autentikasi login. Komponen ini memisahkan logika menjadi fungsi-fungsi kecil yang dapat ditest secara independen.

## Struktur File

### 1. **LoginAuth.jsx** - Main Component
Komponen class-based dengan metode-metode terpisah untuk testing:

```
├── State Management
│   ├── useEmail (boolean) - Menentukan input tipe email atau phone
│   ├── identifier (string) - Email atau nomor telepon
│   ├── password (string) - Password user
│   ├── loading (boolean) - Status loading
│   ├── error (string) - Pesan error
│   ├── success (boolean) - Status success login
│   └── validationErrors (object) - Detail validasi error
│
├── Core Methods (Testable Functions)
│   ├── validateInput() - Validasi input
│   ├── formatIdentifier() - Format identifier (email/phone)
│   ├── createLoginPayload() - Buat payload untuk API
│   ├── handleLoginAPI() - Call API login
│   ├── saveTokenToStorage() - Simpan token ke localStorage
│   ├── handleSubmit() - Handle form submission
│   ├── handleIdentifierChange() - Handle input change
│   ├── handlePasswordChange() - Handle password change
│   ├── toggleInputType() - Toggle email/phone
│   ├── clearError() - Hapus error message
│   └── resetForm() - Reset form
│
└── Render - UI dengan data-testid untuk testing
```

### 2. **LoginAuth.test.jsx** - Unit Tests
File testing dengan 40+ test cases yang mencakup:

- **Component Rendering**: Verifikasi render awal
- **Input Validation**: Semua skenario validasi input
- **Toggle Input Type**: Fungsi toggle email/phone
- **Form Submission**: Success & failure scenarios
- **API Integration**: Mocking API calls
- **Error Handling**: Error messages & recovery
- **State Management**: Loading states & transitions
- **Edge Cases**: Whitespace, case sensitivity, dll

## Installation & Setup

### 1. Install Dependencies
```bash
cd frontend
npm install
# atau jika sudah tersedia
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event jest
```

### 2. Configure Jest
Pastikan `package.json` atau `jest.config.js` sudah terkonfigurasi dengan benar.

**package.json example:**
```json
{
  "jest": {
    "testEnvironment": "jsdom",
    "setupFilesAfterEnv": ["<rootDir>/src/setupTests.js"],
    "moduleNameMapper": {
      "\\.(css|less|scss|sass)$": "identity-obj-proxy"
    }
  }
}
```

### 3. Setup File
Buat `src/setupTests.js`:
```javascript
import '@testing-library/jest-dom';
```

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Specific Test File
```bash
npm test LoginAuth.test
```

### Run with Coverage
```bash
npm test -- --coverage LoginAuth
```

### Watch Mode
```bash
npm test -- --watch
```

## Test Categories

### 1. Rendering Tests
✓ Verifikasi form render dengan benar
✓ Verifikasi placeholder & label
✓ Verifikasi email input tipe awal

### 2. Validation Tests
```javascript
// Empty fields
test('should show error when identifier is empty')

// Min length validation
test('should show error when identifier is less than 3 characters')
test('should show error when password is less than 6 characters')

// Individual field errors
test('validateInput() returns specific error objects')
```

### 3. Toggle Tests
```javascript
// Email to Phone conversion
test('should toggle from email to phone')
test('should change input placeholder on toggle')

// Reset on toggle
test('should clear identifier when toggling')
```

### 4. Submission Tests
```javascript
// Valid submission
test('should submit form with valid email and password')
test('should save token to localStorage')
test('should show success message')

// Invalid submission
test('should show error on API failure')
test('should handle network errors')
```

### 5. Integration Tests
```javascript
// Full flow test
test('should complete full login flow')
test('should call API with correct payload')
test('should handle phone number formatting')
```

## Component Methods - White Box Testing

### `validateInput()`
**Purpose**: Validasi input identifier dan password

**Testing**:
```javascript
it('should return isValid: false when inputs are empty', () => {
  // Mengakses method langsung
  const instance = wrapper.instance();
  const result = instance.validateInput();
  expect(result.isValid).toBe(false);
});
```

**Validation Rules**:
- Identifier: minimal 3 karakter
- Password: minimal 6 karakter
- Keduanya required

### `formatIdentifier()`
**Purpose**: Format identifier sesuai tipe (email atau phone)

**Testing**:
```javascript
it('should lowercase email', () => {
  wrapper.setState({ 
    identifier: 'TEST@EXAMPLE.COM',
    useEmail: true 
  });
  const formatted = instance.formatIdentifier();
  expect(formatted).toBe('test@example.com');
});

it('should add +62 prefix to phone number', () => {
  wrapper.setState({ 
    identifier: '0812345678',
    useEmail: false 
  });
  const formatted = instance.formatIdentifier();
  expect(formatted).toBe('62812345678');
});
```

### `createLoginPayload()`
**Purpose**: Buat object payload untuk API

**Testing**:
```javascript
it('should create email payload', () => {
  wrapper.setState({ 
    identifier: 'test@example.com',
    password: 'password123',
    useEmail: true 
  });
  const payload = instance.createLoginPayload();
  expect(payload).toEqual({
    email: 'test@example.com',
    password: 'password123'
  });
});
```

### `handleLoginAPI()`
**Purpose**: Call API dengan error handling

**Testing**:
```javascript
it('should call api.post with correct endpoint', async () => {
  api.post.mockResolvedValue({ 
    data: { token: 'test-token' } 
  });
  
  const result = await instance.handleLoginAPI();
  expect(api.post).toHaveBeenCalledWith('/auth/login', expect.any(Object));
  expect(result.success).toBe(true);
});

it('should return error object on API failure', async () => {
  api.post.mockRejectedValue({ 
    response: { data: { message: 'Invalid credentials' } } 
  });
  
  const result = await instance.handleLoginAPI();
  expect(result.success).toBe(false);
  expect(result.error).toBe('Invalid credentials');
});
```

### `saveTokenToStorage()`
**Purpose**: Simpan JWT token ke localStorage

**Testing**:
```javascript
it('should save token to localStorage', () => {
  const result = instance.saveTokenToStorage('test-token-123');
  expect(localStorage.getItem('token')).toBe('test-token-123');
  expect(result).toBe(true);
});

it('should return false when token is null', () => {
  const result = instance.saveTokenToStorage(null);
  expect(result).toBe(false);
});
```

## Test Data & Mocking

### Mock API Responses

**Success Response**:
```javascript
api.post.mockResolvedValue({
  data: {
    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    user: { 
      id: 1, 
      email: 'user@example.com',
      role: 'admin'
    }
  }
});
```

**Error Response**:
```javascript
api.post.mockRejectedValue({
  response: {
    status: 401,
    data: { 
      message: 'Kredensial tidak valid' 
    }
  }
});
```

### Test Credentials
```javascript
// Valid credentials
const validEmail = 'test@example.com';
const validPhone = '0812345678';
const validPassword = 'password123';

// Invalid credentials
const shortPassword = '12345';
const shortIdentifier = 'ab';
const emptyField = '';
```

## Running Test Examples

### Example 1: Test Validation
```bash
npm test -- --testNamePattern="Input Validation"
```

### Example 2: Test API Integration
```bash
npm test -- --testNamePattern="Form Submission"
```

### Example 3: Test with Coverage Report
```bash
npm test -- --coverage --collectCoverageFrom="src/components/LoginAuth.jsx"
```

## Coverage Goals

Target coverage untuk LoginAuth component:

| Metric | Target |
|--------|--------|
| Statements | 95%+ |
| Branches | 90%+ |
| Functions | 95%+ |
| Lines | 95%+ |

## Integration dengan Existing App

### 1. Import Component
```javascript
import LoginAuth from './components/LoginAuth';
```

### 2. Add Route
```javascript
// App.jsx atau MainApp.jsx
import LoginAuth from './components/LoginAuth';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login-auth" element={<LoginAuth />} />
      {/* ... routes lainnya */}
    </Routes>
  );
}
```

### 3. Add Callback Handler
```javascript
const handleLoginSuccess = (userData) => {
  console.log('Login successful:', userData);
  navigate('/dashboard');
};

<LoginAuth onLoginSuccess={handleLoginSuccess} />
```

## Data-testid Reference

Semua elemen UI memiliki `data-testid` untuk testing:

```javascript
{
  'identifier-input': input field untuk email/phone,
  'password-input': input field untuk password,
  'identifier-error': error message untuk identifier,
  'password-error': error message untuk password,
  'submit-button': tombol submit,
  'toggle-input-type': tombol toggle email/phone,
  'error-message': error container utama,
  'success-message': success message,
  'reset-button': tombol reset form,
  'close-error': tombol close error
}
```

## Troubleshooting

### Jest Configuration Issues
```bash
# Clear cache
npm test -- --clearCache

# Run with verbose output
npm test -- --verbose
```

### API Mock Issues
```javascript
// Pastikan mock di-clear sebelum setiap test
beforeEach(() => {
  jest.clearAllMocks();
});

// Verify mock calls
expect(api.post).toHaveBeenCalledTimes(1);
expect(api.post).toHaveBeenCalledWith('/auth/login', expectedPayload);
```

### Async/Await Issues
```javascript
// Gunakan waitFor untuk async operations
await waitFor(() => {
  expect(screen.getByTestId('success-message')).toBeInTheDocument();
});

// Atau gunakan act
import { act } from 'react-dom/test-utils';
await act(async () => {
  fireEvent.click(submitButton);
});
```

## Best Practices

1. **Isolasi Fungsi**: Setiap method dapat ditest secara independen
2. **Mock External Dependencies**: Selalu mock API calls
3. **Test State Changes**: Verifikasi state berubah sesuai aksi
4. **Test User Interactions**: Gunakan userEvent bukan fireEvent
5. **Async Testing**: Selalu gunakan waitFor untuk async operations
6. **Clean Up**: Clear mocks & localStorage sebelum setiap test

## Next Steps

1. ✅ Jalankan `npm test` untuk verifikasi setup
2. ✅ Tambahkan komponen ke app routing
3. ✅ Tulis test cases tambahan sesuai kebutuhan
4. ✅ Generate coverage report
5. ✅ Integrate dengan CI/CD pipeline

---

**Created**: June 21, 2026
**Version**: 1.0.0
**Purpose**: White Box Testing untuk Authentication Flow
