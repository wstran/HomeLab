// Network configurations
export const NETWORKS = {
  testnet: {
    name: 'Testnet',
    endpoint: 'https://testnet.toncenter.com/api/v2/jsonRPC',
    explorer: 'https://testnet.tonscan.org',
  },
  mainnet: {
    name: 'Mainnet',
    endpoint: 'https://toncenter.com/api/v2/jsonRPC',
    explorer: 'https://tonscan.org',
  },
} as const;

// Contract addresses
export const CONTRACT_ADDRESSES = {
  testnet: 'EQBePkNAkJIwq3nO7wkb3aGwzFWNT5PoUHQjwhVaRsV2Gk7r',
  mainnet: '', // Add mainnet address when deployed
} as const;

// Default network (testnet for development)
export const DEFAULT_NETWORK: keyof typeof NETWORKS = 'testnet';

// Transaction configurations
export const TRANSACTION_CONFIG = {
  defaultAmount: '0.05', // TON amount for transactions
  timeout: 30000, // 30 seconds
  maxRetries: 3,
} as const;

// UI Constants
export const UI_CONFIG = {
  maxUsernameLength: 50,
  maxKycHashLength: 100,
  loadingTimeout: 5000,
} as const;

// Error messages
export const ERROR_MESSAGES = {
  WALLET_NOT_CONNECTED: 'Please connect your wallet first',
  INVALID_USERNAME: 'Username must be between 3 and 50 characters',
  INVALID_KYC_HASH: 'KYC hash must be a valid hash string',
  TRANSACTION_FAILED: 'Transaction failed. Please try again',
  NETWORK_ERROR: 'Network error. Please check your connection',
  CONTRACT_NOT_FOUND: 'Contract not found on this network',
  DID_NOT_FOUND: 'DID not found for this wallet',
  DID_ALREADY_EXISTS: 'DID already exists for this wallet',
  DID_NOT_ACTIVE: 'DID is not active',
  INVALID_SIGNATURE: 'Invalid signature',
  NONCE_ERROR: 'Invalid nonce. Please try again',
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  DID_REGISTERED: 'DID registered successfully!',
  DID_UPDATED: 'DID updated successfully!',
  DID_REVOKED: 'DID revoked successfully!',
  WALLET_CONNECTED: 'Wallet connected successfully!',
  TRANSACTION_SENT: 'Transaction sent successfully!',
} as const;