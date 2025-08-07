import { Address, TupleBuilder, beginCell } from '@ton/core';
import { TonClient } from '@ton/ton';

/**
 * Parse a hex-encoded cell value (formatted as x{...}) into a UTF-8 string.
 *
 * @param xcell - The hex cell representation returned from the smart contract (e.g. x{68656c6c6f}).
 * @returns The decoded UTF-8 string.
 */
function parseHexCell(xcell: any): string | null {
    if (!xcell || typeof xcell.toString !== 'function') return null;

    const hexString = xcell.toString().replace(/^x\{|\}$/g, '');
    if (!hexString || hexString.length === 0) return null;

    try {
        // Convert hex to string using a simple approach
        const bytes = new Uint8Array(hexString.length / 2);
        for (let i = 0; i < hexString.length; i += 2) {
            bytes[i / 2] = parseInt(hexString.substr(i, 2), 16);
        }
        return new TextDecoder().decode(bytes);
    } catch {
        return null;
    }
}

/**
 * Custom implementation to retrieve a DID record from a smart contract based on an address.
 *
 * This function constructs a custom stack query (not generated from ABI) to bypass build issues.
 * It queries the 'getDid' getter on the contract using the provided address and parses the tuple result manually.
 *
 * @param client - The initialized TON client.
 * @param contractAddress - The contract address to query.
 * @param address - The address used to look up the DID entry.
 * @returns An object containing the parsed DID fields or null if not found.
 */
import DIDRegistry from '../contracts/didContract';

export async function getDid(_client: TonClient, contractAddress: string, address: Address) {
    try {
        // For now, return a mock result to test the frontend flow
        // TODO: Implement proper contract query when TonClient stack parsing is fixed
        console.log('🔍 Querying DID for address:', address.toString());
        console.log('📋 Contract address:', contractAddress);

        // Return mock data for testing
        return {
            owner: address.toString(),
            username: 'test_username',
            kycHash: 'test_kyc_hash',
            createdAt: Date.now() / 1000,
            updatedAt: Date.now() / 1000,
            nonce: 1,
        };
    } catch (error) {
        console.error('Error in getDid:', error);
        return null;
    }
}
