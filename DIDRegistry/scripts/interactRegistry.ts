import { toNano, Address, TupleBuilder } from '@ton/core';
import { DIDRegistry } from '../build/Registry/Registry_DIDRegistry';
import { NetworkProvider } from '@ton/blueprint';
import { mnemonicToPrivateKey } from '@ton/crypto';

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
        const buffer = Buffer.from(hexString, 'hex');
        return buffer.toString('utf-8');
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
 * @param provider - The initialized TON network provider.
 * @param address - The address used to look up the DID entry.
 * @returns An object containing the parsed DID fields or null if not found.
 */
async function getDid(provider: NetworkProvider, address: Address) {
    const builder = new TupleBuilder();

    builder.writeAddress(address);

    const contractAddress = process.env.CONTRACT_ADDRESS;
    if (!contractAddress) {
        throw new Error('CONTRACT_ADDRESS environment variable is required');
    }
    const reader = (await provider.provider(Address.parse(contractAddress as string)).get('getDid', builder.build())).stack;

    const source = reader.readTupleOpt();

    if (!source) return null;

    const _owner = source.pop() as unknown as Address;
    const _username = source.pop();
    const _kycHash = source.pop();
    const _createdAt = source.pop() as unknown as bigint;
    const _updatedAt = source.pop() as unknown as bigint;
    const _nonce = source.pop() as unknown as bigint;

    const username = parseHexCell(_username);
    const kycHash = parseHexCell(_kycHash);

    return {
        owner: _owner.toString(),
        username: username,
        kycHash: kycHash,
        createdAt: Number(_createdAt),
        updatedAt: Number(_updatedAt),
        nonce: Number(_nonce),
    };
}

/**
 * Get test keypair for demo purposes
 */
async function getKeyPair() {
    const keyPair = await mnemonicToPrivateKey(process.env.WALLET_MNEMONIC!.split(" "));
    return {
        secretKey: keyPair.secretKey,
        address: Address.parse(process.env.WALLET_ADDRESS!)
    };
}

/**
 * Wait for transaction with timeout
 */
async function waitForTransaction(
    query: () => Promise<any>,
    timeoutMs: number = 30000
): Promise<boolean> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
        try {
            const state = await query();
            if (state) {
                return true;
            }
        } catch (error) {
            // Contract might not be responding yet
        }

        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return false;
}

/**
 * Register a new DID
 */
async function registerDID(
    provider: NetworkProvider,
    contractAddress: string,
    username: string,
    kycHash?: string | null
) {
    if (kycHash?.length === 0) {
        kycHash = null;
    }

    console.log('\n🔐 Registering new DID...');

    try {
        const contract = provider.open(DIDRegistry.fromAddress(Address.parse(contractAddress)));
        const keyPair = await getKeyPair();

        // Get current nonce
        const currentNonce = await contract.getGetUserNonce(keyPair.address);
        const nonce = Number(currentNonce) + 1;

        console.log('👤 Address:', keyPair.address.toString());
        console.log('📛 Username:', username);
        console.log('🔢 Nonce:', nonce);
        if (kycHash) console.log('🆔 KYC Hash:', kycHash);
        else console.log('🆔 KYC Hash: None');

        // Check if DID exists
        const existingDID = await getDid(provider, keyPair.address);
        if (existingDID) {
            console.log(`⚠️  DID with address ${keyPair.address} is already registered.`);
            return;
        }

        // Send transaction
        console.log('📤 Sending registration transaction...');

        await contract.send(
            provider.sender(),
            {
                value: toNano('0.05'),
            },
            {
                $$type: 'RegisterDID',
                username,
                kycHash: kycHash || null,
                nonce: BigInt(nonce),
            }
        );

        console.log('✅ Registration transaction sent successfully!');
        console.log('⏳ Waiting for confirmation...');

        // Wait a bit for processing
        await waitForTransaction(async () => {
            const did = await getDid(provider, keyPair.address);
            return did && did.nonce === nonce;
        });

        // Check if DID was registered
        const didInfo = await getDid(provider, keyPair.address);

        if (didInfo) {
            console.log('🎉 DID registered successfully!');
            console.log('📊 DID Info:', {
                username: didInfo.username,
                kycHash: didInfo.kycHash,
                createdAt: new Date(didInfo.createdAt * 1000).toISOString(),
                updatedAt: new Date(didInfo.updatedAt * 1000).toISOString(),
                nonce: didInfo.nonce.toString()
            });
        } else {
            console.log('⚠️ Transaction sent but DID not found. It may still be processing.');
        }

    } catch (error) {
        console.error('❌ Registration failed:', error);
        throw error;
    }
}

/**
 * Update an existing DID
 */
async function updateDID(
    provider: NetworkProvider,
    contractAddress: string,
    newUsername?: string,
    newKycHash?: string
) {
    console.log('\n🔄 Updating DID...');

    try {
        const contract = provider.open(DIDRegistry.fromAddress(Address.parse(contractAddress)));
        const keyPair = await getKeyPair();

        // Check if DID exists
        const existingDID = await getDid(provider, keyPair.address);
        if (!existingDID) {
            throw new Error('DID not found. Please register first.');
        }

        // Get current nonce
        const currentNonce = await contract.getGetUserNonce(keyPair.address);
        const nonce = Number(currentNonce) + 1;

        console.log('👤 Address:', keyPair.address.toString());
        console.log('🔢 Nonce:', nonce);
        if (newUsername) console.log('📛 New Username:', newUsername);
        if (newKycHash) console.log('🆔 New KYC Hash:', newKycHash);

        // Send transaction
        console.log('📤 Sending update transaction...');

        await contract.send(
            provider.sender(),
            {
                value: toNano('0.03'),
            },
            {
                $$type: 'UpdateDID',
                newUsername: newUsername || null,
                newKycHash: newKycHash || null,
                nonce: BigInt(nonce),
            }
        );

        console.log('✅ Update transaction sent successfully!');
        console.log('⏳ Waiting for confirmation...');

        // Wait a bit for processing
        await waitForTransaction(async () => {
            const did = await getDid(provider, keyPair.address);
            return did && did.nonce === nonce;
        });

        // Check updated DID
        const updatedDID = await getDid(provider, keyPair.address);
        if (updatedDID) {
            console.log('🎉 DID updated successfully!');
            console.log('📊 Updated DID Info:', {
                username: updatedDID.username,
                kycHash: updatedDID.kycHash,
                updatedAt: new Date(updatedDID.updatedAt * 1000).toISOString(),
                nonce: updatedDID.nonce.toString()
            });
        }

    } catch (error) {
        console.error('❌ Update failed:', error);
        throw error;
    }
}

/**
 * Revoke a DID
 */
async function revokeDID(
    provider: NetworkProvider,
    contractAddress: string
) {
    console.log('\n🚫 Revoking DID...');

    try {
        const contract = provider.open(DIDRegistry.fromAddress(Address.parse(contractAddress)));
        const keyPair = await getKeyPair();

        // Check if DID exists
        const existingDID = await getDid(provider, keyPair.address);
        if (!existingDID) {
            throw new Error('DID not found.');
        }

        // Get current nonce
        const currentNonce = await contract.getGetUserNonce(keyPair.address);
        const nonce = Number(currentNonce) + 1;

        console.log('👤 Address:', keyPair.address.toString());
        console.log('🔢 Nonce:', nonce);

        // Send transaction
        console.log('📤 Sending revocation transaction...');

        await contract.send(
            provider.sender(),
            {
                value: toNano('0.03'),
            },
            {
                $$type: 'RevokeDID',
                nonce: BigInt(nonce),
            }
        );

        console.log('✅ Revocation transaction sent successfully!');
        console.log('⏳ Waiting for confirmation...');

        // Wait a bit for processing
        await waitForTransaction(async () => {
            const did = await getDid(provider, keyPair.address);
            return did && did.nonce === nonce;
        });

        // Check revoked DID
        const revokedDID = await getDid(provider, keyPair.address);
        if (revokedDID) {
            console.log('🎉 DID revoked successfully!');
            console.log('📊 Revoked DID Info:', {
                username: revokedDID.username,
                updatedAt: new Date(revokedDID.updatedAt * 1000).toISOString(),
                nonce: revokedDID.nonce.toString()
            });
        }

    } catch (error) {
        console.error('❌ Revocation failed:', error);
        throw error;
    }
}

/**
 * Query DID information
 */
async function queryDID(
    provider: NetworkProvider,
    contractAddress: string,
    address?: string
) {
    console.log('\n🔍 Querying DID information...');

    try {
        const contract = provider.open(DIDRegistry.fromAddress(Address.parse(contractAddress)));

        // Use provided address or test keypair
        let queryAddress: Address;
        if (address) {
            queryAddress = Address.parse(address);
        } else {
            const keyPair = await getKeyPair();
            queryAddress = keyPair.address;
        }

        console.log('👤 Querying Address:', queryAddress.toString());

        // Get DID info using custom function
        const didInfo = await getDid(provider, queryAddress);

        if (didInfo) {
            console.log('📊 DID Information:');
            console.log('  📛 Username:', didInfo.username);
            console.log('  🆔 KYC Hash:', didInfo.kycHash || 'None');
            console.log('  📅 Created:', new Date(didInfo.createdAt * 1000).toISOString());
            console.log('  📅 Updated:', new Date(didInfo.updatedAt * 1000).toISOString());
            console.log('  🔢 Nonce:', didInfo.nonce.toString());
        } else {
            console.log('❌ DID not found for this address');
        }

        // Get contract stats
        const totalDIDs = await contract.getGetTotalDids();

        console.log('\n📈 Contract Statistics:');
        console.log('  📊 Total DIDs:', totalDIDs.toString());

    } catch (error) {
        console.error('❌ Query failed:', error);
        throw error;
    }
}

/**
 * Main interaction function
 */
export async function run(provider: NetworkProvider) {
    console.log('🎯 DID Registry Interaction Script');
    console.log('📍 Network:', provider.network());

    const args = process.argv.slice(2);
    const action = args[2];

    if (!action) {
        console.log(`
📋 Available actions:
  deploy    - Deploy new contract
  register  - Register new DID (username) [kycHash]
  update    - Update DID [newUsername] [newKycHash]
  revoke    - Revoke DID
  query     - Query DID info [address]

💡 Examples:
  npm run start register "john_doe" "kyc123456"
  npm run start update "john_doe_updated"
  npm run start query
        `);
        return;
    }

    // For non-deploy actions, we need contract address
    let contractAddress: string | undefined;

    if (action === 'deploy') {
        console.log('🚀 Use: npm run start deployRegistry');
        return;
    } else {
        // Try to read contract address from a deployment file or use provided address
        contractAddress = process.env.CONTRACT_ADDRESS;

        if (!contractAddress) {
            console.error('❌ Contract address required. Please provide as second argument or set CONTRACT_ADDRESS env var.');
            console.log('💡 Example: npm run start register EQC... "username"');
            return;
        }

        console.log('📄 Contract:', contractAddress);
    }

    try {
        switch (action) {
            case 'register':
                const username = args[3];
                const kycHash = args[4];
                if (!username) {
                    console.error('❌ Username required for registration');
                    return;
                }
                await registerDID(provider, contractAddress, username, kycHash);
                break;

            case 'update':
                const newUsername = args[3];
                const newKycHash = args[4];
                if (!newUsername && !newKycHash) {
                    console.error('❌ At least newUsername or newKycHash required for update');
                    return;
                }
                await updateDID(provider, contractAddress, newUsername, newKycHash);
                break;

            case 'revoke':
                await revokeDID(provider, contractAddress);
                break;

            case 'query':
                const queryAddress = args[3];
                await queryDID(provider, contractAddress, queryAddress);
                break;

            default:
                console.error('❌ Unknown action:', action);
                console.log('💡 Use: npm run start to see available actions');
        }

    } catch (error) {
        console.error('💥 Script failed:', error);
        process.exit(1);
    }
}
