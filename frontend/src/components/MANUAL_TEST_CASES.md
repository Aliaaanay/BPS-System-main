# Manual Test Cases - LoginAuth Component

Panduan testing manual untuk LoginAuth component dengan white box testing approach.

## Test Environment Setup

```
Frontend URL: http://localhost:5173/login-auth
Backend API: http://localhost:3000/auth/login
Browser: Chrome/Firefox (dengan DevTools)
```

## Test Case 1: Validasi Input - Email Kosong

**Objective**: Verifikasi validasi error untuk email kosong

**Steps**:
1. Buka halaman login-auth
2. Kosongkan field email (default kosong)
3. Isi password dengan "password123"
4. Klik tombol "Login"

**Expected Result**:
- Error message muncul di bawah field email
- Text: "Email atau nomor telepon wajib diisi"
- Input field email ter-highlight dengan border merah
- Form tidak di-submit ke API

**White Box Check**:
- `validateInput()` mengembalikan `isValid: false`
- State `validationErrors.identifier` berisi message
- `handleLoginAPI()` tidak dipanggil

---

## Test Case 2: Validasi Input - Password Kurang dari 6 Karakter

**Objective**: Verifikasi validasi panjang password minimal 6

**Steps**:
1. Isi email: "test@example.com"
2. Isi password: "12345" (5 karakter)
3. Klik tombol "Login"

**Expected Result**:
- Error message muncul di bawah password field
- Text: "Password minimal 6 karakter"
- State tidak berubah
- API tidak dipanggil

**White Box Check**:
- `validateInput()` mendeteksi password.length < 6
- `validationErrors.password` diset

---

## Test Case 3: Toggle Input Type - Email ke Phone

**Objective**: Verifikasi toggle antara email dan phone input

**Steps**:
1. Default state: Email field (type="email")
2. Klik "Gunakan Nomor Telepon"
3. Verifikasi perubahan
4. Isi nomor: "0812345678"
5. Klik toggle sekali lagi

**Expected Result**:
- After toggle 1:
  - Input type berubah menjadi "tel"
  - Placeholder berubah ke "08XXXXXXXXXX"
  - Field sebelumnya di-clear
  - State `useEmail` = false
  
- After toggle 2:
  - Input type kembali ke "email"
  - Placeholder kembali ke "nama@example.com"
  - Field di-clear lagi (value = "")
  - State `useEmail` = true

**White Box Check**:
- `toggleInputType()` men-set `useEmail` ke opposite value
- `identifier` di-reset ke empty string
- `validationErrors` di-reset

---

## Test Case 4: Format Phone Number

**Objective**: Verifikasi formatting phone number dengan +62 prefix

**Steps**:
1. Toggle ke Phone input
2. Isi nomor: "0812345678"
3. Isi password: "password123"
4. Buka DevTools → Network tab
5. Klik "Login"

**Expected Result**:
- Di Network tab, POST request ke `/auth/login` dengan payload:
  ```json
  {
    "phone": "62812345678",
    "password": "password123"
  }
  ```
- Nomor "0812345678" di-transform menjadi "62812345678"
- Digit-digit non-numeric dihapus

**White Box Check**:
- `formatIdentifier()` ketika `useEmail=false`:
  - Remove non-digit characters: `identifier.replace(/\D/g, '')`
  - Add "62" prefix jika belum ada
  - Return "62812345678"
- `createLoginPayload()` menggunakan formatted value

---

## Test Case 5: Email Case Insensitivity

**Objective**: Verifikasi email di-lowercase secara otomatis

**Steps**:
1. Isi email: "TEST@EXAMPLE.COM"
2. Isi password: "password123"
3. Buka DevTools → Network
4. Klik "Login"

**Expected Result**:
- API request payload:
  ```json
  {
    "email": "test@example.com",
    "password": "password123"
  }
  ```
- Email input value ditampilkan: "TEST@EXAMPLE.COM" (di UI tetap)
- Tapi payload yang dikirim: "test@example.com" (lowercase)

**White Box Check**:
- `formatIdentifier()` memanggil `.toLowerCase()`
- Original state value tidak berubah
- Payload menggunakan formatted value

---

## Test Case 6: Successful Login Flow

**Objective**: Verifikasi login berhasil end-to-end

**Prerequisites**:
- User sudah terdaftar dengan email: "user@example.com", password: "password123"

**Steps**:
1. Isi email: "user@example.com"
2. Isi password: "password123"
3. Klik "Login"
4. Tunggu loading selesai
5. Check localStorage

**Expected Result**:
- Button menampilkan "Logging in..." dengan spinner
- Input fields di-disable
- Success message muncul: "✓ Login berhasil!"
- Di localStorage, terdapat item:
  - Key: "token"
  - Value: JWT token string

**White Box Check**:
- `state.loading` = true → submit button di-disable
- `handleLoginAPI()` dipanggil
- API response status 200
- `saveTokenToStorage(token)` men-set localStorage
- `state.success` = true
- `state.error` = ""

**DevTools Check**:
```javascript
// Di console:
localStorage.getItem('token')
// Output: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## Test Case 7: Invalid Credentials

**Objective**: Verifikasi error handling saat password salah

**Prerequisites**:
- User terdaftar dengan email: "user@example.com", password: "correctpassword"

**Steps**:
1. Isi email: "user@example.com"
2. Isi password: "wrongpassword"
3. Klik "Login"
4. Tunggu response

**Expected Result**:
- Error message muncul: "Kredensial tidak valid"
- Error container background merah
- Close button (×) tersedia
- Success message tidak muncul
- Token tidak tersimpan di localStorage

**White Box Check**:
- `handleLoginAPI()` catch error dari API
- `response.status` = 401
- `state.error` diset dengan message
- `state.success` = false
- `saveTokenToStorage()` tidak dipanggil
- `localStorage.getItem('token')` = null

---

## Test Case 8: User Not Found

**Objective**: Verifikasi error saat user tidak terdaftar

**Steps**:
1. Isi email: "nonexistent@example.com"
2. Isi password: "password123"
3. Klik "Login"

**Expected Result**:
- Error message muncul: "Pengguna tidak ditemukan"
- State loading berakhir
- API error dengan status 404

**White Box Check**:
- Backend mengembalikan 404 error
- `handleLoginAPI()` return `{success: false, error: "...", status: 404}`
- Error ditampilkan di UI

---

## Test Case 9: Clear Error Message

**Objective**: Verifikasi close button error message berfungsi

**Steps**:
1. Trigger error (lihat Test Case 7)
2. Error message muncul
3. Klik tombol × di sebelah kanan error message
4. Verifikasi error hilang

**Expected Result**:
- Error message menghilang
- State `error` di-reset ke ""
- Form masih bisa digunakan lagi

**White Box Check**:
- `clearError()` di-call
- `state.error` = ""
- Re-render menghapus error element dari DOM

---

## Test Case 10: Reset Form Button

**Objective**: Verifikasi reset form mengembalikan ke state awal

**Setup**:
1. Isi email: "test@example.com"
2. Isi password: "password123"
3. Trigger error jika perlu

**Steps**:
1. Klik tombol "Reset Form" (biru muda di bawah)
2. Verifikasi perubahan

**Expected Result**:
- Field identifier: ""
- Field password: ""
- Error message: ""
- Success message: ""
- Validation errors: {}
- State loading: false

**White Box Check**:
- `resetForm()` di-call
- Semua state di-reset ke nilai awal
- Form siap untuk input baru

---

## Test Case 11: Whitespace Trimming

**Objective**: Verifikasi whitespace di-trim dari input

**Steps**:
1. Isi email: "  test@example.com  " (dengan space)
2. Isi password: "password123"
3. Buka DevTools Network
4. Klik Login (pastikan credentials valid)

**Expected Result**:
- Payload email: "test@example.com" (tanpa leading/trailing spaces)
- UI display: tetap "  test@example.com  " (value asli)
- API request: cleaned value

**White Box Check**:
- `formatIdentifier()` memanggil `.trim()`
- `validateInput()` menggunakan `identifier.trim().length`

---

## Test Case 12: Disable State During Loading

**Objective**: Verifikasi semua input di-disable saat loading

**Setup**:
- Pastikan test API server berjalan lambat (delay response)

**Steps**:
1. Isi valid credentials
2. Klik "Login"
3. Sesaat sebelum response, coba:
   - Ketik di email field
   - Ketik di password field
   - Klik toggle button
   - Klik reset button

**Expected Result**:
- Email input tidak menerima input
- Password input tidak menerima input
- Semua button di-disable (opacity berkurang)
- Hanya setelah response selesai menjadi enabled lagi

**White Box Check**:
- `state.loading` = true
- Semua input `disabled={loading}` property
- CSS opacity: 0.7 untuk disabled state

---

## Test Case 13: Component State Display (For Testing)

**Objective**: Verifikasi state display berfungsi untuk debugging

**Steps**:
1. Isi beberapa field
2. Scroll ke bawah
3. Lihat "Component State (Testing Only)" section
4. Verify state object ditampilkan

**Expected Result**:
- JSON state ditampilkan real-time
- Update setiap kali ada perubahan
- Berguna untuk debugging white box testing

**White Box Check**:
```javascript
{
  "useEmail": true,
  "identifier": "test@example.com",
  "password": "password123",
  "loading": false,
  "error": "",
  "success": false,
  "token": null,
  "validationErrors": {}
}
```

---

## Test Case 14: Multiple Failed Attempts

**Objective**: Verifikasi handling multiple login attempts

**Steps**:
1. Attempt 1: Password salah → error
2. Clear error
3. Attempt 2: Email kosong → validation error
4. Fill email
5. Attempt 3: Success login

**Expected Result**:
- Setiap attempt diperlakukan independen
- Previous errors di-clear sebelum attempt baru
- State consistency terjaga

**White Box Check**:
- Each attempt: `error` di-reset ke ""
- `validationErrors` di-reset sebelum submit
- State clean di setiap submission

---

## Test Case 15: Network Error Handling

**Objective**: Verifikasi handling network errors

**Setup**:
- Matikan backend server atau disconnect internet

**Steps**:
1. Isi valid credentials
2. Klik Login
3. Tunggu network error

**Expected Result**:
- Error message: "Terjadi kesalahan tidak terduga"
- Form tetap usable
- Bisa retry login

**White Box Check**:
- API call fail
- Catch block menangkap error
- Generic error message ditampilkan
- `state.success` = false

---

## Test Case Summary Table

| # | Test Case | Input | Expected Output | Status |
|----|-----------|-------|-----------------|--------|
| 1 | Email Kosong | - | Validation error | ☐ |
| 2 | Password < 6 | "12345" | Validation error | ☐ |
| 3 | Toggle Type | - | Input type berubah | ☐ |
| 4 | Phone Format | "0812345678" | API: "62812345678" | ☐ |
| 5 | Email Case | "TEST@EXAMPLE.COM" | API: lowercase | ☐ |
| 6 | Success Login | Valid creds | Token saved | ☐ |
| 7 | Invalid Creds | Wrong password | 401 error | ☐ |
| 8 | User Not Found | Non-existent email | 404 error | ☐ |
| 9 | Clear Error | Click × | Error hilang | ☐ |
| 10 | Reset Form | Click reset | Form cleared | ☐ |
| 11 | Whitespace | "  email  " | Trimmed | ☐ |
| 12 | Loading State | Click login | Inputs disabled | ☐ |
| 13 | State Display | - | JSON visible | ☐ |
| 14 | Multiple Attempts | - | State consistent | ☐ |
| 15 | Network Error | Offline | Generic error | ☐ |

---

## Debugging Tips

### Check State via Console
```javascript
// Temukan komponen instance
const element = document.querySelector('[data-testid="submit-button"]');

// Di React DevTools, inspect component
// Lihat state section
```

### Monitor API Calls
```javascript
// DevTools → Network tab
// Filter: XHR
// Lihat request payload dan response
```

### Validate Form Submission
```javascript
// DevTools → Console
// Type: 
localStorage.getItem('token')
// Shows token value atau null
```

### Check Validation Logic
```javascript
// Inspect input fields
document.querySelector('[data-testid="identifier-input"]').value
document.querySelector('[data-testid="password-input"]').value
```

---

## Notes

- Setiap test case harus berdiri sendiri (tidak depend pada test lain)
- Reset state antara test cases
- Dokumentasikan hasil testing dengan screenshot jika perlu
- Report bugs dengan detail: steps, expected, actual result

---

**Last Updated**: June 21, 2026
**Component Version**: 1.0.0
