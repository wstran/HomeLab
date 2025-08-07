# 💬 DID Telegram Mini App

## Frontend Implementation

This folder contains the **Telegram Mini App** frontend implementation for interacting with the DID Registry smart contract. Built with React, TypeScript, and TailwindCSS, it provides a user interface for managing decentralized identities.

### 🎯 Core Features

- **Wallet Integration**: TonConnect integration for TON wallets
- **DID Management**: Register, update, and revoke DIDs through UI
- **Real-time Status**: Transaction status and feedback
- **Responsive Design**: Optimized for mobile and desktop usage
- **Telegram Integration**: Native Telegram WebApp SDK integration

### 🚀 Live Demo

**Try the application directly**: [Telegram Mini App Demo](https://t.me/did_mini_bot/did)

---

## 🏗️ Application Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Telegram App   │────▶│  React Frontend  │────▶│  TonConnect SDK │
│  (User Interface)│     │  (TypeScript)    │     │  (Wallet Conn.) │
└─────────────────┘     └──────────────────┘     └─────────────────┘
         │                        │                        │
         │                        │                        ▼
         │                        │               ┌─────────────────┐
         │                        │               │  TON Blockchain │
         │                        └──────────────▶│  (Smart Contract)│
         │                                        └─────────────────┘
         └───────────────────────────────────────▶│                 │
                                                  └─────────────────┘
```

### Tech Stack

- **Frontend**: React 18 + TypeScript
- **Styling**: TailwindCSS
- **Wallet**: TonConnect UI React
- **TON SDK**: @ton/core, @ton/ton
- **Telegram**: @twa-dev/sdk
- **Build Tool**: Vite

---

## 🚀 Quick Start

### Prerequisites

```bash
# Install Node.js dependencies
npm install

# Install development dependencies
npm install -D @types/node @types/react
```

### Development

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Environment Configuration

Create a `.env` file with the following variables:

```bash
# Contract configuration
VITE_CONTRACT_ADDRESS="EQBePkNAkJIwq3nO7wkb3aGwzFWNT5PoUHQjwhVaRsV2Gk7r"

# TonConnect configuration
VITE_TONCONNECT_MANIFEST_URL="https://your-app.com/tonconnect-manifest.json"
```

---

## 📱 User Interface Components

### Main Dashboard

The main dashboard provides an overview of the user's DID status and available actions:

- **Wallet Connection**: Connect/disconnect TON wallet
- **DID Status**: Display current DID information
- **Action Buttons**: Register, update, or revoke DID
- **Transaction Status**: Real-time transaction feedback

### DID Registration Form

```typescript
interface RegisterDIDParams {
    username: string;
    kycHash?: string;
}
```

Features:
- Username validation
- Optional KYC hash input
- Nonce management
- Transaction confirmation

### DID Update Form

```typescript
interface UpdateDIDParams {
    newUsername?: string;
    newKycHash?: string;
}
```

Features:
- Partial updates (username or KYC hash)
- Validation of existing DID
- Optimistic UI updates

### Transaction Loading Overlay

Real-time transaction status with:
- Transaction hash display
- Countdown timer
- Success/error feedback
- Automatic DID refresh

---

## 🔧 Technical Implementation

### Custom Hooks

#### useContract Hook

```typescript
const useContract = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const registerDID = async (params: RegisterDIDParams) => {
        // Implementation
    };

    const updateDID = async (params: UpdateDIDParams) => {
        // Implementation
    };

    const revokeDID = async () => {
        // Implementation
    };

    const getDID = async (address: string) => {
        // Implementation
    };

    return {
        loading,
        error,
        success,
        registerDID,
        updateDID,
        revokeDID,
        getDID,
        clearError,
        clearSuccess
    };
};
```

#### TonConnect Integration

```typescript
import { useTonConnectModal, useTonConnectUI } from '@tonconnect/ui-react';

const { open } = useTonConnectModal();
const [tonConnectUI] = useTonConnectUI();

// Connect wallet
const handleConnect = () => {
    open();
};

// Get connected account
const account = tonConnectUI.account;
```

### Error Handling

```typescript
const ERROR_MESSAGES = {
    WALLET_NOT_CONNECTED: 'Please connect your wallet first',
    DID_NOT_FOUND: 'No DID found for this address',
    INVALID_USERNAME: 'Username must be 3-50 characters long',
    TRANSACTION_FAILED: 'Transaction failed. Please try again',
    NETWORK_ERROR: 'Network error. Please check your connection'
};
```

### Success Messages

```typescript
const SUCCESS_MESSAGES = {
    DID_REGISTERED: 'DID registered successfully!',
    DID_UPDATED: 'DID updated successfully!',
    DID_REVOKED: 'DID revoked successfully!',
    WALLET_CONNECTED: 'Wallet connected successfully!'
};
```

---

## 🎨 UI/UX Design

### Design Principles

1. **Mobile-First**: Optimized for Telegram mobile app usage
2. **Intuitive Navigation**: Clear action buttons and status indicators
3. **Real-time Feedback**: Live transaction status and error handling
4. **Accessibility**: High contrast and readable typography

### Component Structure

```
src/
├── components/
│   ├── Button.tsx              # Reusable button component
│   ├── Card.tsx                # Card container component
│   ├── DIDInfo.tsx             # DID information display
│   ├── RegisterForm.tsx        # DID registration form
│   ├── UpdateForm.tsx          # DID update form
│   └── TransactionLoadingOverlay.tsx # Transaction status
├── hooks/
│   └── useContract.ts          # Contract interaction hook
├── utils/
│   └── constants.ts            # Error and success messages
└── types/
    └── index.ts                # TypeScript type definitions
```

### Styling

- **TailwindCSS**: Utility-first CSS framework
- **Responsive Design**: Mobile and desktop optimized
- **Dark/Light Mode**: Automatic theme detection
- **Telegram Integration**: Native Telegram WebApp styling

---

## 🔒 Security Features

### Wallet Security

1. **TonConnect Integration**: Secure wallet connection via TonConnect
2. **Transaction Signing**: All transactions require wallet approval
3. **Address Verification**: Automatic sender verification on blockchain
4. **Nonce Management**: Prevents replay attacks

### Data Validation

```typescript
const validateUsername = (username: string): boolean => {
    return username.length >= 3 && username.length <= 50;
};

const validateKycHash = (kycHash: string): boolean => {
    return /^[a-fA-F0-9]{64}$/.test(kycHash);
};
```

---

## 📊 Performance Optimization

### Code Splitting

- **Route-based splitting**: Separate bundles for different pages
- **Component lazy loading**: Load components on demand
- **Asset optimization**: Compressed images and fonts

### Caching Strategy

- **Nonce caching**: Prevents redundant nonce requests
- **DID data caching**: Cache user DID information
- **Transaction status**: Real-time status updates

### Bundle Optimization

- **Tree shaking**: Remove unused code
- **Minification**: Compressed production builds
- **CDN integration**: Fast asset delivery

---

## 🧪 Testing

### Unit Tests

```bash
# Run unit tests
npm test

# Run tests with coverage
npm test -- --coverage
```

### Integration Tests

- **Wallet connection flow**
- **DID registration process**
- **Transaction confirmation**
- **Error handling scenarios**

### Manual Testing

- **Mobile device testing**
- **Different wallet testing**
- **Network error scenarios**
- **Transaction failure handling**

---

## 🚀 Deployment

### Production Build

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

### Telegram Mini App Setup

1. **Bot Configuration**: Set up Telegram bot with Mini App
2. **Web App URL**: Configure production URL
3. **TonConnect Manifest**: Deploy manifest file
4. **SSL Certificate**: Ensure HTTPS for production

### Deployment Checklist

- [ ] Environment variables configured
- [ ] Contract address updated
- [ ] TonConnect manifest deployed
- [ ] SSL certificate installed
- [ ] Performance testing completed
- [ ] Mobile testing completed

---

## 📱 Telegram Mini App Features

### Native Integration

- **Telegram WebApp SDK**: Native Telegram functionality
- **Theme Detection**: Automatic light/dark mode
- **Back Button**: Native navigation support
- **Haptic Feedback**: Mobile vibration feedback

### User Experience

- **Wallet Connection**: Easy wallet connection process
- **Intuitive Interface**: Clear action buttons
- **Real-time Updates**: Live transaction status
- **Error Recovery**: Graceful error handling

---

## 📝 License

This project is licensed under the MIT License.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

---

## 📞 Support

For questions or issues, please open an issue on GitHub.