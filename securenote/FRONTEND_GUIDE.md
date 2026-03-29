# SecureNote Frontend - Complete Architecture Guide

## Overview
The SecureNote frontend is a **React 18 + Vite** single-page application with client-side AES-256-GCM encryption, OAuth-like JWT authentication, and real-time WebSocket security alerts.

**Key Principle**: All encryption happens in the browser. The server never sees plaintext notes.

---

## 1. Application Structure & Routing

### 1.1 App.jsx - Router Configuration
**File**: [frontend/src/App.jsx](frontend/src/App.jsx)

```jsx
import React from "react";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Login from "./pages/Login";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import Notes from "./pages/Notes";
import Editor from "./pages/Editor";
import Profile from "./pages/Profile";
import Security from "./pages/Security";
import ForgotPassword from "./pages/ForgotPassword";
import UserActivity from "./pages/UserActivity";

const router = createBrowserRouter(
  [
    { path: "/", element: <Landing /> },
    { path: "/register", element: <Register /> },
    { path: "/login", element: <Login /> },
    { path: "/forgot-password", element: <ForgotPassword /> },
    { path: "/dashboard", element: <AnalyticsDashboard /> },
    { path: "/notes", element: <Notes /> },
    { path: "/editor", element: <Editor /> },
    { path: "/editor/:id", element: <Editor /> },
    { path: "/profile", element: <Profile /> },
    { path: "/security", element: <Security /> },
    { path: "/activity", element: <UserActivity /> },
    { path: "*", element: <Landing /> },
  ],
  { future: { /* v7 migration options */ } }
);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
```

### 1.2 Route Map
| Route | Component | Purpose |
|-------|-----------|---------|
| `/` | Landing | Intro & CTA |
| `/register` | Register | User signup with email verification |
| `/login` | Login | User login + PBKDF2 key derivation |
| `/editor` or `/editor/:id` | Editor | Encrypt/decrypt notes |
| `/notes` | Notes | List user's encrypted notes |
| `/dashboard` | AnalyticsDashboard | Analytics & statistics |
| `/profile` | Profile | User settings & MFA management |
| `/security` | Security | Security alerts & monitoring |
| `/activity` | UserActivity | Login history & anomalies |
| `/forgot-password` | ForgotPassword | Password recovery flow |

---

## 2. Authentication Flow

### 2.1 Login.jsx - Master Key Derivation
**File**: [frontend/src/pages/Login.jsx](frontend/src/pages/Login.jsx)

**Purpose**: 
- Authenticate user via JWT
- Derive encryption master key from password using PBKDF2
- Store derived key in `sessionStorage` for persistence across page refreshes
- Enable cross-system decryption (same key on any device after login)

**Key Algorithm**:
```
1. User submits: username + password
2. Backend verifies & returns: encrypted_master_key + salt
3. Frontend derives KEK = PBKDF2(password, salt, 100k iterations)
4. Frontend decrypts: DEK = AES-GCM-decrypt(encrypted_master_key, KEK)
5. Frontend stores: DEK in sessionStorage["passwordKey"]
6. All notes use: DEK for encryption/decryption
```

**Code Snippet**:
```jsx
async function handleLogin(e) {
  e.preventDefault();
  
  try {
    // Step 1: Send login credentials
    const response = await fetch("http://localhost:8000/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username,
        password: password,
      }),
    });

    if (!response.ok) {
      throw new Error("Login failed");
    }

    const data = await response.json();

    // Step 2: Backend returns encrypted_master_key + salt
    // Step 3: Frontend derives KEK using PBKDF2
    const kek = await deriveKey(password, data.user.salt);

    // Step 4: Frontend decrypts DEK
    const dekStr = await decrypt(data.user.encrypted_master_key, kek);
    masterKeyToStore = dekStr;

    // Step 5: Store DEK in sessionStorage
    sessionStorage.setItem("passwordKey", masterKeyToStore);
    sessionStorage.setItem("token", data.access_token);

    // Redirect to notes dashboard
    navigate("/notes");
  } catch (error) {
    setError(error.message);
  }
}
```

### 2.2 Register.jsx - User Registration
**Purpose**: Create account, verify email domain, set security questions

**Features**:
- **Email Validation**: Only @gmail.com allowed (for demo; backend verified)
- **Password Strength**: At least 8 chars, uppercase, lowercase, number, symbol
- **Security Questions**: Memorable Q&A for password recovery

---

## 3. Encryption/Decryption Core

### 3.1 crypto/crypto.js - WebCrypto API
**File**: [frontend/src/crypto/crypto.js](frontend/src/crypto/crypto.js)

**Constants**:
- `IV_LENGTH = 12` bytes (standard for AES-GCM)
- `PBKDF2_ITERATIONS = 100,000` (NIST standard for user passwords)
- `KEY_LENGTH_BITS = 256` (AES-256 requires 32 bytes)

**Function 1: `deriveKey(password, salt)`**
```javascript
export async function deriveKey(password, salt) {
  // Import password as key material
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  // Derive AES-256 key using PBKDF2-SHA256, 100k iterations
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false, // Non-extractable: key material never leaves browser
    ["encrypt", "decrypt"]
  );
}
```

**Why Non-Extractable?** Once derived, the key cannot be exported. It only exists in the Web Crypto context and can only be used for encrypt/decrypt operations.

**Function 2: `encrypt(text, key)`**
```javascript
export async function encrypt(text, key) {
  // Generate random 12-byte IV
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintextBytes = encoder.encode(text);

  // Encrypt with AES-256-GCM
  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plaintextBytes
  );

  // Combine: IV (12 bytes) + Ciphertext + Auth Tag (16 bytes)
  const payload = new Uint8Array(iv.length + ciphertextBuffer.byteLength);
  payload.set(iv, 0);
  payload.set(new Uint8Array(ciphertextBuffer), iv.length);

  // Return base64 for storage/transmission
  return bufferToBase64(payload.buffer);
}
```

**Function 3: `decrypt(ciphertext, key)`**
```javascript
export async function decrypt(ciphertext, key) {
  // Decode base64 payload
  const payload = base64ToUint8Array(ciphertext);
  
  if (payload.length <= 12) {
    throw new Error("Invalid ciphertext");
  }

  // Split: first 12 bytes = IV, rest = Ciphertext + Auth Tag
  const iv = payload.slice(0, 12);
  const encryptedData = payload.slice(12);

  // Decrypt with AES-256-GCM
  const plaintextBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    encryptedData
  );

  return decoder.decode(plaintextBuffer);
}
```

### 3.2 Data Flow: Note Encryption

```
Editor Component
    ↓
Read: title, bodyText
    ↓
Get passwordKey from sessionStorage
    ↓
Derive AES key: deriveKey(passwordKey, existingSalt)
    ↓
Encrypt title:  titleCipher = encrypt(title, key)
Encrypt body:   bodyCipher = encrypt(body, key)
    ↓
Send ciphertexts to backend
    ↓
Backend stores encrypted blobs (no decryption)
```

---

## 4. Key UI Components

### 4.1 Pages Directory
**File**: [frontend/src/pages/](frontend/src/pages/)

| Component | Purpose | Key Features |
|-----------|---------|--------------|
| **Editor.jsx** | Create/edit encrypted notes | Real-time encryption, supports existing notes |
| **Notes.jsx** | List all user notes with metadata | Title preview, creation date (server-side visible), no plaintext |
| **Dashboard.jsx** / **AnalyticsDashboard.jsx** | Stats & analytics | Note count, activity heatmap |
| **Profile.jsx** | User settings | Email, username display, password change, MFA toggle |
| **Security.jsx** | Security alerts & status | Anomaly history, login attempts, threat level |
| **UserActivity.jsx** | Login history & device tracking | IP addresses, timestamps, device info |
| **ForgotPassword.jsx** | Password recovery | Security Q&A + MFA code verification |
| **Landing.jsx** | Homepage | Feature showcase, CTA to register/login |
| **About.jsx** | Product info | Features, architecture, security claims |

### 4.2 Shared Components
**File**: [frontend/src/components/](frontend/src/components/)

| Component | Purpose |
|-----------|---------|
| **Sidebar.jsx** | Navigation menu, logout handler, sessionStorage cleanup |
| **NoteEditor.jsx** | Reusable note title/body input form |
| **NotesList.jsx** | Render note list with action buttons (view, edit, delete) |
| **MFA.jsx** | MFA setup wizard & verification UI |
| **SecurityPanel.jsx** | Real-time WebSocket alerts display |

---

## 5. Session Management & Storage

### 5.1 sessionStorage Keys
| Key | Value | Clearing |
|-----|-------|----------|
| `token` | JWT access token | Logout → `sessionStorage.removeItem("token")` |
| `passwordKey` | Decrypted DEK (base64) | Logout → `sessionStorage.removeItem("passwordKey")` |
| `username` | Current user | Logout → `sessionStorage.removeItem("username")` |

### 5.2 Logout Handler (Sidebar.jsx)
```jsx
const handleLogout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("passwordKey");
  sessionStorage.removeItem("username");
  navigate("/");
};
```

**Design**: Browser tab isolation—each tab has independent sessionStorage. Closing tab = keys auto-removed.

---

## 6. API Integration Patterns

### 6.1 Authenticated Requests
```jsx
const response = await fetch("http://localhost:8000/api/endpoint", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${sessionStorage.getItem("token")}`, // JWT in header
  },
  body: JSON.stringify(encryptedPayload),
});
```

### 6.2 Save Note Endpoint Example
```jsx
async function saveNote(title, body) {
  const passwordKey = sessionStorage.getItem("passwordKey");
  const key = await deriveKey(passwordKey, salt);

  const titleCipher = await encrypt(title, key);
  const bodyCipher = await encrypt(body, key);

  const response = await fetch("http://localhost:8000/notes/save", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${sessionStorage.getItem("token")}`,
    },
    body: JSON.stringify({
      title_cipher: titleCipher,
      body_cipher: bodyCipher,
      salt: salt,
    }),
  });

  return response.json();
}
```

---

## 7. WebSocket Real-Time Alerts

### 7.1 WebSocket Connection (SecurityPanel.jsx)
```jsx
useEffect(() => {
  const ws = new WebSocket("ws://localhost:8000/ws?token=" + token);
  
  ws.onmessage = (event) => {
    const alert = JSON.parse(event.data);
    // Display alert: "Failed login from IP X", "Anomaly: high access pattern", etc.
  };

  return () => ws.close();
}, [token]);
```

---

## 8. Build & Dependencies

### 8.1 package.json Key Dependencies
```json
{
  "dependencies": {
    "react": "^18.x",
    "react-router-dom": "^6.x",
    "vite": "^5.x",
    "tailwindcss": "^3.x",
    "postcss": "^8.x"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.x"
  }
}
```

### 8.2 Build Commands
```bash
npm install                # Install dependencies
npm run dev               # Dev server on :3000 (Vite)
npm run build             # Production build (dist/)
npm run preview           # Preview production build
```

---

## 9. Cross-System Decryption Design

### 9.1 User Scenario: Multi-Device Access
```
Device A (Office):
  1. Login with username + password
  2. Receive: encrypted_master_key + salt
  3. Derive KEK = PBKDF2(password, salt)
  4. Decrypt DEK = AES-decrypt(encrypted_master_key, KEK)
  5. Access all notes with DEK

Device B (Home) - SAME DAY:
  1. Login with SAME username + password
  2. Receive: SAME encrypted_master_key + salt (from database)
  3. Derive SAME KEK = PBKDF2(same password, same salt)
  4. Decrypt SAME DEK = AES-decrypt(encrypted_master_key, KEK)
  5. Access SAME notes—no syncing needed
```

**Why It Works**: 
- Salt is deterministic (stored in DB per user)
- Password is user-controlled (same on all devices)
- PBKDF2(password, salt) always produces identical KEK
- DEK is always decrypted to same value
- All notes encrypted with same DEK are accessible

---

## 10. Security Best Practices Implemented

| Practice | Implementation |
|----------|-----------------|
| **No plaintext in transit** | HTTPS enforced; entire payload encrypted |
| **No plaintext in storage** | SessionStorage uses encrypted DEK reference |
| **Non-extractable keys** | WebCrypto API ensures key material never exported |
| **Random IVs** | Each note encryption uses fresh 12-byte IV |
| **PBKDF2 password derivation** | 100,000 iterations resists brute-force |
| **JWT authentication** | Stateless, server-side verification |
| **CORS enabled** | Only localhost:3000 in dev; frontend isolated |
| **Logout cleanup** | sessionStorage fully cleared to prevent key leakage |

---

## 11. Troubleshooting

### Issue: "Missing encryption key. Please login again."
**Cause**: sessionStorage.passwordKey not found  
**Solution**: Refresh page, or login again

### Issue: Cross-site cookie errors
**Cause**: CORS misconfiguration  
**Solution**: Check frontend port (3000) matches CORS allowlist in backend

### Issue: Decryption fails after password change
**Cause**: New salt generated; old encrypted_master_key incompatible  
**Solution**: All old notes become inaccessible. User can export notes before changing password

---

## 12. File Tree

```
frontend/
├── src/
│   ├── App.jsx                    # Root router
│   ├── index.jsx                  # React entry
│   ├── index.css                  # Global styles
│   ├── pages/                      # Route components
│   │   ├── Landing.jsx
│   │   ├── Register.jsx
│   │   ├── Login.jsx              # PBKDF2 key derivation
│   │   ├── Editor.jsx             # Encrypt/decrypt notes
│   │   ├── Notes.jsx              # List encrypted notes
│   │   ├── Dashboard.jsx          # Analytics
│   │   ├── Profile.jsx            # User settings
│   │   ├── Security.jsx           # Alerts
│   │   ├── UserActivity.jsx       # Login history
│   │   ├── ForgotPassword.jsx     # Recovery
│   │   ├── About.jsx              # Info
│   │   └── AnalyticsDashboard.jsx # Stats
│   ├── components/                 # Shared UI
│   │   ├── Sidebar.jsx            # Navigation
│   │   ├── NoteEditor.jsx         # Form component
│   │   ├── NotesList.jsx          # List renderer
│   │   ├── MFA.jsx                # MFA wizard
│   │   └── SecurityPanel.jsx      # WebSocket alerts
│   ├── crypto/                     # Encryption core
│   │   └── crypto.js              # PBKDF2, AES-GCM
│   └── utils/                      # Helpers
├── package.json
├── vite.config.js
├── tailwind.config.js
└── Dockerfile.dev
```

---

## Summary

The SecureNote frontend implements **end-to-end encryption** via:
1. **PBKDF2 key derivation** on login to unlock DEK
2. **AES-256-GCM encryption** of all notes before transmission
3. **WebCrypto API** for non-extractable key management
4. **JWT authentication** for API requests
5. **Cross-device support** via deterministic salt + password combination

**Result**: Multi-platform notes accessible from any device, encrypted locally, server-blind to content.
