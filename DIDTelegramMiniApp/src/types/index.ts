// DID Registry types
export interface DIDInfo {
  address: string;
  username: string;
  kycHash?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  nonce: number;
}

export interface RegisterDIDParams {
  username: string;
  kycHash?: string;
}

export interface UpdateDIDParams {
  newUsername?: string;
  newKycHash?: string;
}

export interface ContractMessage {
  $$type: string;
  [key: string]: any;
}

export interface WalletInfo {
  address: string;
  publicKey: string;
  connected: boolean;
}

export interface TransactionStatus {
  loading: boolean;
  success?: boolean;
  error?: string;
  hash?: string;
}

// App state types
export interface AppState {
  wallet: WalletInfo | null;
  didInfo: DIDInfo | null;
  transactionStatus: TransactionStatus;
  loading: boolean;
  error: string | null;
}

// Component props types
export interface ButtonProps {
  children: any;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  className?: string;
}

export interface InputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'password' | 'email';
  required?: boolean;
  error?: string;
  className?: string;
}

export interface CardProps {
  children: any;
  title?: string;
  className?: string;
}

// Environment types
export interface Environment {
  contractAddress: string;
  network: 'testnet' | 'mainnet';
}