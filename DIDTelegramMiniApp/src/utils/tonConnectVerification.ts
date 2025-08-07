/**
 * TON Connect SignData Verification
 * Based on exact format from Tonkeeper source code:
 * tonkeeper-web/packages/core/src/service/tonConnect/signUtils.ts
 */

import { Address } from '@ton/core';
import { signVerify } from '@ton/crypto';
import crypto from 'crypto';

export interface SignDataVerificationParams {
  signData: any; // Use any to handle TON Connect SignDataResponse type flexibly
  publicKey: string;
}

/**
 * Create hash using exact Tonkeeper format
 * Format: 0xffff + "ton-connect/sign-data/" + workchain + addressHash + domainLen + domain + timestamp + "txt" + payloadLen + payload
 */
function createTonkeeperHash(payloadText: string, address: string, domain: string, timestamp: number): Buffer {
  // Parse address
  const parsedAddr = Address.parse(address);

  // Create workchain buffer (4 bytes, int32BE)
  const wcBuffer = Buffer.alloc(4);
  wcBuffer.writeInt32BE(parsedAddr.workChain);

  // Create domain buffer
  const domainBuffer = Buffer.from(domain, 'utf8');
  const domainLenBuffer = Buffer.alloc(4);
  domainLenBuffer.writeUInt32BE(domainBuffer.length);

  // Create timestamp buffer (8 bytes, BigUint64BE)
  const tsBuffer = Buffer.alloc(8);
  tsBuffer.writeBigUInt64BE(BigInt(timestamp));

  // Create payload buffer (text type)
  const payloadPrefix = Buffer.from('txt'); // for text type
  const payloadBuffer = Buffer.from(payloadText, 'utf8');
  const payloadLenBuffer = Buffer.alloc(4);
  payloadLenBuffer.writeUInt32BE(payloadBuffer.length);

  // Combine according to Tonkeeper format
  const message = new Uint8Array([
    ...new Uint8Array([0xff, 0xff]),           // prefix 0xffff
    ...new Uint8Array(Buffer.from('ton-connect/sign-data/')), // magic string
    ...new Uint8Array(wcBuffer),                            // workchain (4 bytes)
    ...new Uint8Array(parsedAddr.hash),                     // address hash (32 bytes)
    ...new Uint8Array(domainLenBuffer),                     // domain length (4 bytes)
    ...new Uint8Array(domainBuffer),                        // domain (UTF-8)
    ...new Uint8Array(tsBuffer),                            // timestamp (8 bytes)
    ...new Uint8Array(payloadPrefix),                       // "txt" (3 bytes)
    ...new Uint8Array(payloadLenBuffer),                    // payload length (4 bytes)
    ...new Uint8Array(payloadBuffer)                        // payload content
  ]);

  // Hash with SHA-256 (like Tonkeeper)
  return crypto.createHash('sha256').update(message).digest();
}

/**
 * Verify TON Connect signData signature using exact Tonkeeper format
 */
export async function verifyTonConnectSignature(params: SignDataVerificationParams): Promise<boolean> {
  try {
    const { signData, publicKey } = params;

    console.log('🔐 Verifying TON Connect signature với exact format...');
    console.log('📍 Signer address:', signData.address);
    console.log('🌐 Domain:', signData.domain);
    console.log('⏰ Timestamp:', signData.timestamp);
    console.log('🔑 Public key:', publicKey);

    // Extract text from payload (handle different payload structures)
    const payloadText = signData.payload?.text || signData.payload?.message || '';
    if (!payloadText) {
      throw new Error('No text content found in payload');
    }

    // Create hash using exact Tonkeeper format
    const messageHash = createTonkeeperHash(
      payloadText,
      signData.address,
      signData.domain,
      signData.timestamp
    );

    // Convert data for verification
    const signatureBuffer = Buffer.from(signData.signature, 'base64');
    const publicKeyBuffer = Buffer.from(publicKey, 'hex');

    console.log('📊 Verification data:');
    console.log(`- Message hash: ${messageHash.toString('hex')}`);
    console.log(`- Signature length: ${signatureBuffer.length} bytes`);
    console.log(`- Public key length: ${publicKeyBuffer.length} bytes`);

    // Verify signature
    const isValid = signVerify(messageHash, signatureBuffer, publicKeyBuffer);

    console.log(`🎯 Verification result: ${isValid ? '✅ VALID' : '❌ INVALID'}`);

    return isValid;

  } catch (error) {
    console.error('💥 Error verifying signature:', error);
    return false;
  }
}

/**
 * Verify address matches connected wallet (additional security check)
 */
export function verifyAddressMatch(signData: any, connectedAddress: string): boolean {
  const addressMatch = signData.address === connectedAddress;

  if (!addressMatch) {
    console.error('❌ Address mismatch:', {
      signedBy: signData.address,
      connectedWallet: connectedAddress
    });
  } else {
    console.log('✅ Address matches connected wallet');
  }

  return addressMatch;
}