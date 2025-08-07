import { useState, useCallback } from 'react';
import { useTonConnectUI } from '@tonconnect/ui-react';
import { useTonClient } from './useTonClient';
import { useAsyncInitialize } from './useAsyncInitialize';
import { useTonConnect } from './useTonConnect';
import { Address, toNano } from '@ton/core';
import DIDRegistry from '../contracts/didContract';
import { getDid } from '../utils/didUtils';
import { CONTRACT_ADDRESSES } from '@/utils/constants';
import type { RegisterDIDParams, UpdateDIDParams, DIDInfo } from '@/types';
import { toUserFriendlyAddress } from '@tonconnect/sdk';

// Nonce cache to prevent race conditions
const nonceCache = new Map<string, number>();

// Function to clear nonce cache
export const clearNonceCache = () => {
  nonceCache.clear();
  console.log('Nonce cache cleared');
};

export const useContract = () => {
  const [tonConnectUI] = useTonConnectUI();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Transaction countdown states
  const [isTransactionPending, setIsTransactionPending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [transactionType, setTransactionType] = useState<'register' | 'update' | 'revoke' | null>(null);

  const client = useTonClient();
  const { sender } = useTonConnect();

  const didContract = useAsyncInitialize(async () => {
    if (!client) return;
    const contract = new DIDRegistry(
      Address.parse(CONTRACT_ADDRESSES.testnet)
    );
    return client.open(contract);
  }, [client]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearSuccess = useCallback(() => {
    setSuccess(null);
  }, []);

  // Start transaction countdown
  const startTransactionCountdown = useCallback((type: 'register' | 'update' | 'revoke') => {
    setIsTransactionPending(true);
    setTransactionType(type);
    setCountdown(type === 'revoke' ? 20 : 15);

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsTransactionPending(false);
          setTransactionType(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return timer;
  }, []);

  // Close transaction overlay manually
  const closeTransactionOverlay = useCallback(() => {
    setIsTransactionPending(false);
    setTransactionType(null);
    setCountdown(0);
  }, []);

  const getNonce = useCallback(async (address: string): Promise<number> => {
    if (!didContract) {
      throw new Error('Contract not initialized');
    }

    try {
      const addressObj = Address.parse(address);
      const nonce = await didContract.getGetUserNonce(addressObj);
      console.log('Current nonce for address:', address, 'nonce:', nonce);

      // Update cache
      nonceCache.set(address, nonce || 0);
      return nonce || 0;
    } catch (err) {
      console.error('Error getting nonce:', err);
      return nonceCache.get(address) || 0;
    }
  }, [didContract]);

  const getNextNonce = useCallback(async (address: string): Promise<number> => {
    const currentNonce = await getNonce(address);
    const nextNonce = currentNonce + 1;

    // Update cache immediately to prevent race conditions
    nonceCache.set(address, nextNonce);

    console.log('Using next nonce for address:', address, 'nonce:', nextNonce);
    return nextNonce;
  }, [getNonce]);

  const registerDID = useCallback(async (address: string, params: RegisterDIDParams) => {
    if (!tonConnectUI.account || !didContract) {
      setError('Wallet not connected or contract not initialized');
      return { success: false, error: 'Wallet not connected or contract not initialized' };
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const nonce = await getNextNonce(address);

      console.log('Registering DID with nonce:', nonce);

      await didContract.sendRegister(sender, {
        username: params.username,
        kycHash: params.kycHash || null,
        nonce: BigInt(nonce),
        value: toNano('0.05'),
      });

      // Start countdown after transaction is sent
      startTransactionCountdown('register');
      setSuccess('DID registration transaction sent successfully');
      return { success: true };

    } catch (err) {
      console.error('Registration error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Registration failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [tonConnectUI, didContract, sender, getNextNonce, startTransactionCountdown]);

  const updateDID = useCallback(async (address: string, params: UpdateDIDParams) => {
    if (!tonConnectUI.account || !didContract) {
      setError('Wallet not connected or contract not initialized');
      return { success: false, error: 'Wallet not connected or contract not initialized' };
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const addressObj = Address.parse(address);

      // Get next nonce
      const nonce = await getNextNonce(address);

      console.log('Updating DID with nonce:', nonce);

      // Check if DID exists
      const existingDID = await DIDExists(address);
      if (!existingDID) {
        setError('DID not found. Please register first.');
        return { success: false, error: 'DID not found. Please register first.' };
      }

      // Send transaction
      await didContract.sendUpdate(sender, {
        newUsername: params.newUsername || null,
        newKycHash: params.newKycHash || null,
        nonce: BigInt(nonce),
        value: toNano('0.03'),
      });

      // Start countdown after transaction is sent
      startTransactionCountdown('update');
      setSuccess('DID update transaction sent successfully');
      return { success: true };

    } catch (err) {
      console.error('Update error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Update failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [tonConnectUI, didContract, sender, getNextNonce, startTransactionCountdown]);

  const revokeDID = useCallback(async (address: string) => {
    if (!tonConnectUI.account || !didContract) {
      setError('Wallet not connected or contract not initialized');
      return { success: false, error: 'Wallet not connected or contract not initialized' };
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const addressObj = Address.parse(address);

      // Get next nonce
      const nonce = await getNextNonce(address);

      console.log('Revoking DID with nonce:', nonce);

      // Check if DID exists
      const existingDID = await DIDExists(address);;
      if (!existingDID) {
        setError('DID not found.');
        return { success: false, error: 'DID not found.' };
      }

      // Send transaction
      await didContract.sendRevoke(sender, {
        nonce: BigInt(nonce),
        value: toNano('0.03'),
      });

      // Start countdown after transaction is sent
      startTransactionCountdown('revoke');
      setSuccess('DID revocation transaction sent successfully');
      return { success: true };

    } catch (err) {
      console.error('Revoke error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Revoke failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [tonConnectUI, didContract, sender, getNextNonce, startTransactionCountdown]);

  const DIDExists = useCallback(async (address: string): Promise<boolean> => {
    console.log('🔍 getDID called with address:', address);

    if (!didContract || !client) {
      console.log('❌ Contract or client not initialized');
      return false;
    }

    try {
      const addressObj = Address.parse(address);
      console.log('📋 Parsed address:', addressObj.toString());

      return !!await didContract.getGetDidUsername(addressObj);
    } catch (err) {
      console.error('❌ Get DID error:', err);
      return false;
    }
  }, [didContract, client]);

  const getDID = useCallback(async (address: string): Promise<DIDInfo | null> => {
    console.log('🔍 getDID called with address:', address);

    if (!didContract || !client) {
      console.log('❌ Contract or client not initialized');
      return null;
    }

    try {
      // Parse address trực tiếp (raw format từ wallet)
      const addressObj = Address.parse(address);
      console.log('📋 Parsed address:', addressObj.toString());

      // Add delay to avoid rate limiting
      // await new Promise(resolve => setTimeout(resolve, 1000));

      // Use the custom getDid utility function (same as interactRegistry.ts)
      let [username, kycHash] = await Promise.all([
        didContract.getGetDidUsername(addressObj),
        didContract.getGetDidKycHash(addressObj),
        // didContract.getGetUserNonce(addressObj)
      ]);

      let nonce;

      if (username) {
        await new Promise(resolve => setTimeout(resolve, 2000));

        nonce = await didContract.getGetUserNonce(addressObj);
      }

      // const didData = await getDid(client, CONTRACT_ADDRESSES.testnet, addressObj);
      // console.log('📥 getDid result:', didData);

      if (!username || nonce === undefined) {
        console.log('❌ No DID data returned');
        return null;
      }

      const result = {
        address: address,
        username: username || '',
        kycHash: kycHash || undefined,
        nonce: nonce,
      };

      console.log('✅ Final DID info:', result);
      return result as any;
    } catch (err) {
      console.error('❌ Get DID error:', err);
      return null;
    }
  }, [didContract, client]);

  return {
    loading,
    error,
    success,
    registerDID,
    updateDID,
    revokeDID,
    getDID,
    DIDExists,
    clearError,
    clearSuccess,
    // Transaction countdown states
    isTransactionPending,
    countdown,
    transactionType,
    closeTransactionOverlay,
  };
};