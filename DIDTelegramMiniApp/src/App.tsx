import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useContract, clearNonceCache } from '@/hooks/useContract';
import { DIDInfoComponent } from '@/components/DIDInfo';
import { RegisterForm } from '@/components/RegisterForm';
import { UpdateForm } from '@/components/UpdateForm';
import { TransactionLoadingOverlay } from '@/components/TransactionLoadingOverlay';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import {
  Wallet,
  User,
  RefreshCw,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import type { RegisterDIDParams, UpdateDIDParams } from '@/types';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/utils/constants';
import { useTonConnectModal, useTonConnectUI } from '@tonconnect/ui-react';
import { Address } from '@ton/core';

const Dashboard: React.FC = () => {
  const { open } = useTonConnectModal();
  const [tonConnectUI] = useTonConnectUI();

  const {
    loading: contractLoading,
    error: contractError,
    success: contractSuccess,
    registerDID,
    updateDID,
    revokeDID,
    getDID,
    clearError,
    clearSuccess,
    // Transaction countdown states
    isTransactionPending,
    countdown,
    transactionType,
    closeTransactionOverlay,
  } = useContract();

  const [didInfo, setDidInfo] = useState<any>(null);
  const [didLoading, setDidLoading] = useState(false);
  const [didError, setDidError] = useState<string | null>(null);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [showUpdateForm, setShowUpdateForm] = useState(false);

  const handleRefresh = useCallback(async () => {
    if (tonConnectUI.account?.address) {
      setDidLoading(true);
      setDidError(null);

      try {
        const did = await getDID(tonConnectUI.account.address);
        setDidInfo(did);
      } catch (err) {
        console.error('Error fetching DID:', err);
        setDidError('Failed to fetch DID information');
      } finally {
        setDidLoading(false);
      }
    }

  }, [tonConnectUI.account?.address, getDID]);

  // Only refresh DID info when wallet is connected and account changes
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (tonConnectUI.connected && tonConnectUI.account?.address) {
      timer = setTimeout(handleRefresh, 400);
    } else {
      // Clear DID info when wallet disconnects
      setDidInfo(null);
      setDidError(null);
      setShowRegisterForm(false);
      setShowUpdateForm(false);
      // Clear nonce cache when wallet disconnects
      clearNonceCache();
    }

    return () => clearTimeout(timer);
  }, [tonConnectUI.connected, tonConnectUI.account?.address, handleRefresh]);

  useEffect(() => {
    if (countdown === 1) {
      handleRefresh();
    }
  }, [countdown]);

  // Handle contract success/error states
  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (contractSuccess) {
      clearSuccess();
      // Refresh DID info after successful transaction
      if (tonConnectUI.account?.address) {
        timer = setTimeout(handleRefresh, 400);
      }
    } else if (contractError) {
      clearError();
    }

    return () => clearTimeout(timer);
  }, [contractSuccess, contractError, clearSuccess, clearError, handleRefresh, tonConnectUI.account?.address]);

  const handleRegister = useCallback(async (address: string, params: RegisterDIDParams) => {
    const result = await registerDID(address, params);

    if (result.success) {
      setShowRegisterForm(false);
    }
  }, [registerDID]);

  const handleUpdate = useCallback(async (address: string, params: UpdateDIDParams) => {
    const result = await updateDID(address, params);

    if (result.success) {
      setShowUpdateForm(false);
    }
  }, [updateDID]);

  const handleRevoke = useCallback(async (address: string) => {
    const confirmed = window.confirm(
      'Are you sure you want to revoke your DID? This action cannot be undone.'
    );

    if (!confirmed) return;

    const result = await revokeDID(address);

    if (result.success) {
      // Success message will be shown via useEffect
    }
  }, [revokeDID]);

  const handleDisconnect = useCallback(() => {
    if (tonConnectUI.connected) {
      tonConnectUI.disconnect();
      // Clear nonce cache when manually disconnecting
      clearNonceCache();
    }
  }, [tonConnectUI]);

  // Show wallet connection prompt if not connected
  if (!tonConnectUI.connected) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-md mx-auto">
            <div className="text-center py-8">
              <Wallet className="w-12 h-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Connect Your Wallet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Please connect your TON wallet to access the DID Registry.
              </p>
              <Button onClick={open}>
                <Wallet className="w-4 h-4 mr-2" />
                Connect Wallet
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              DID Registry
            </h1>
            <Button onClick={handleRefresh} loading={didLoading} variant="secondary">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          {/* Wallet Info */}
          <Card className="mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Wallet className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Connected Wallet
                  </p>
                  <button
                    className="hover:cursor-pointer text-xs text-gray-500 dark:text-gray-400 font-mono hover:text-red-500 transition-colors"
                    onClick={() => {handleDisconnect(); open()}}
                    title="Click to disconnect wallet"
                  >
                    {tonConnectUI.account && `${Address.parse(tonConnectUI.account?.address!).toString().slice(0, 8)}...${Address.parse(tonConnectUI.account?.address!).toString().slice(-4)}`}
                  </button>
                </div>
              </div>
              {tonConnectUI.account && <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm text-green-600 dark:text-green-400">
                  Connected
                </span>
              </div>}
            </div>
          </Card>
        </div>

        {/* Error Display */}
        {(didError || contractError) && (
          <Card className="mb-6 border-red-200 dark:border-red-800">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <span className="text-sm text-red-700 dark:text-red-300">
                {didError || contractError}
              </span>
              <Button
                onClick={() => {
                  if (didError) setDidError(null);
                  if (contractError) clearError();
                }}
                variant="secondary"
                className="ml-auto text-xs"
              >
                Dismiss
              </Button>
            </div>
          </Card>
        )}

        {/* Loading State */}
        {didLoading && (
          <Card className="mb-6">
            <div className="text-center py-8">
              <div className="loading-spinner mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading DID information...</p>
            </div>
          </Card>
        )}

        {/* DID Information */}
        {(!didLoading && didInfo) && tonConnectUI.account?.address && (
          <div className="mb-6">
            <DIDInfoComponent
              did={didInfo}
              onEdit={() => setShowUpdateForm(true)}
              onRevoke={() => handleRevoke(tonConnectUI.account!.address!)}
              loading={contractLoading}
            />
          </div>
        )}

        {/* No DID State */}
        {!didLoading && !didInfo && !showRegisterForm && (
          <Card className="mb-6">
            <div className="text-center py-8">
              <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                No DID Found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                You don't have a registered DID yet. Create one to get started.
              </p>
              <Button onClick={() => setShowRegisterForm(true)}>
                <User className="w-4 h-4 mr-2" />
                Register DID
              </Button>
            </div>
          </Card>
        )}

        {/* Register Form */}
        {showRegisterForm && tonConnectUI.account?.address && (
          <div className="mb-6">
            <RegisterForm
              onSubmit={(params) => handleRegister(tonConnectUI.account!.address!, params)}
              loading={contractLoading}
              error={contractError || undefined}
            />
            <div className="mt-4">
              <Button
                onClick={() => setShowRegisterForm(false)}
                variant="secondary"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Update Form */}
        {showUpdateForm && didInfo && (
          <div className="mb-6">
            <UpdateForm
              did={didInfo}
              onSubmit={(params) => handleUpdate(tonConnectUI.account!.address!, params)}
              onCancel={() => setShowUpdateForm(false)}
              loading={contractLoading}
              error={contractError || undefined}
            />
          </div>
        )}

        {/* Transaction Status */}
        {contractLoading && (
          <Card className="mb-6">
            <div className="text-center py-4">
              <div className="loading-spinner mx-auto mb-2"></div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Processing transaction...
              </p>
            </div>
          </Card>
        )}

        {/* Success Message */}
        {contractSuccess && (
          <Card className="mb-6 border-green-200 dark:border-green-800">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span className="text-sm text-green-700 dark:text-green-300">
                {contractSuccess}
              </span>
            </div>
          </Card>
        )}
      </div>

      {/* Transaction Loading Overlay */}
      <TransactionLoadingOverlay
        isVisible={isTransactionPending}
        countdown={countdown}
        transactionType={transactionType}
        onClose={closeTransactionOverlay}
      />
    </div>
  );
};

// Main App Component
const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;