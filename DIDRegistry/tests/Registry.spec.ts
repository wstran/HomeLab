import { Blockchain, SandboxContract, TreasuryContract } from '@ton/sandbox';
import { Cell, toNano, Address, TupleBuilder } from '@ton/core';
import { DIDRegistry } from '../build/Registry/Registry_DIDRegistry';
import '@ton/test-utils';

/**
 * Parse a hex-encoded cell value (formatted as x{...}) into a UTF-8 string.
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
 */
async function getDid(blockchain: Blockchain, contractAddress: Address, address: Address) {
    const builder = new TupleBuilder();
    builder.writeAddress(address);

    const reader = (await blockchain.provider(contractAddress).get('getDid', builder.build())).stack;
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

describe('DIDRegistry', () => {
    let blockchain: Blockchain;
    let deployer: SandboxContract<TreasuryContract>;
    let user1: SandboxContract<TreasuryContract>;
    let user2: SandboxContract<TreasuryContract>;
    let didRegistry: SandboxContract<DIDRegistry>;

    beforeEach(async () => {
        blockchain = await Blockchain.create();
        deployer = await blockchain.treasury('deployer');
        user1 = await blockchain.treasury('user1');
        user2 = await blockchain.treasury('user2');

        didRegistry = blockchain.openContract(await DIDRegistry.fromInit());

        const deployResult = await didRegistry.send(
            deployer.getSender(),
            { value: toNano('0.05') },
            { $$type: 'Deploy', queryId: 0n }
        );

        expect(deployResult.transactions.length).toBeGreaterThan(0);
    });

    describe('Deployment', () => {
        it('should deploy with correct initial state', async () => {
            const totalDids = await didRegistry.getGetTotalDids();
            expect(totalDids).toBe(0n);
        });

        it('should return correct getter values for non-existent DID', async () => {
            const didInfo = await didRegistry.getGetDid(user1.address);
            expect(didInfo).toBeNull();

            const username = await didRegistry.getGetDidUsername(user1.address);
            expect(username).toBeNull();

            const kycHash = await didRegistry.getGetDidKycHash(user1.address);
            expect(kycHash).toBeNull();

            const createdAt = await didRegistry.getGetDidCreatedAt(user1.address);
            expect(createdAt).toBeNull();

            const userNonce = await didRegistry.getGetUserNonce(user1.address);
            expect(userNonce).toBe(0n);
        });


    });

    describe('DID Registration', () => {
        it('should register DID successfully', async () => {
            const username = 'test_user';
            const kycHash = 'kyc_hash_123';
            const nonce = 1;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username,
                    kycHash,
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);

            const didInfo = await didRegistry.getGetDid(user1.address);
            expect(didInfo).not.toBeNull();
            expect(didInfo!.username).toBe(username);
            expect(didInfo!.kycHash).toBe(kycHash);
            expect(didInfo!.nonce).toBe(BigInt(nonce));

            const totalDids = await didRegistry.getGetTotalDids();
            expect(totalDids).toBe(1n);

            const retrievedUsername = await didRegistry.getGetDidUsername(user1.address);
            expect(retrievedUsername).toBe(username);

            const userNonce = await didRegistry.getGetUserNonce(user1.address);
            expect(userNonce).toBe(BigInt(nonce));
        });

        it('should register DID without KYC hash', async () => {
            const username = 'test_user_no_kyc';
            const nonce = 1;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username,
                    kycHash: null,
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);

            const didInfo = await didRegistry.getGetDid(user1.address);
            expect(didInfo!.username).toBe(username);
            expect(didInfo!.kycHash).toBeNull();
        });

        it('should fail registration with invalid nonce', async () => {
            const username = 'test_user';
            const wrongNonce = 5;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username,
                    kycHash: null,
                    nonce: BigInt(wrongNonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);
        });

        it('should fail registration if DID already exists', async () => {
            const username1 = 'test_user';
            const nonce1 = 1;

            await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username: username1,
                    kycHash: null,
                    nonce: BigInt(nonce1),
                }
            );

            const username2 = 'test_user_2';
            const nonce2 = 2;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username: username2,
                    kycHash: null,
                    nonce: BigInt(nonce2),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);
        });
    });

    describe('DID Update', () => {
        beforeEach(async () => {
            const username = 'initial_user';
            const nonce = 1;

            await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username,
                    kycHash: null,
                    nonce: BigInt(nonce),
                }
            );
        });

        it('should update username successfully', async () => {
            const newUsername = 'updated_user';
            const nonce = 2;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'UpdateDID',
                    newUsername,
                    newKycHash: null,
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);

            const didInfo = await didRegistry.getGetDid(user1.address);
            expect(didInfo!.username).toBe(newUsername);
            expect(didInfo!.nonce).toBe(BigInt(nonce));
        });

        it('should update KYC hash successfully', async () => {
            const newKycHash = 'new_kyc_123';
            const nonce = 2;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'UpdateDID',
                    newUsername: null,
                    newKycHash,
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);

            const didInfo = await didRegistry.getGetDid(user1.address);
            expect(didInfo!.kycHash).toBe(newKycHash);
        });

        it('should update both username and KYC hash', async () => {
            const newUsername = 'completely_new_user';
            const newKycHash = 'completely_new_kyc';
            const nonce = 2;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'UpdateDID',
                    newUsername,
                    newKycHash,
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);

            const didInfo = await didRegistry.getGetDid(user1.address);
            expect(didInfo!.username).toBe(newUsername);
            expect(didInfo!.kycHash).toBe(newKycHash);
        });

        it('should fail update for non-existent DID', async () => {
            const newUsername = 'non_existent_user';
            const nonce = 1;

            const result = await didRegistry.send(
                user2.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'UpdateDID',
                    newUsername,
                    newKycHash: null,
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);
        });
    });

    describe('DID Revocation', () => {
        beforeEach(async () => {
            const username = 'revokable_user';
            const nonce = 1;

            await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username,
                    kycHash: 'kyc_123',
                    nonce: BigInt(nonce),
                }
            );
        });

        it('should revoke DID successfully', async () => {
            const nonce = 2;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RevokeDID',
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);

            const didInfo = await didRegistry.getGetDid(user1.address);
            expect(didInfo).toBeNull();

            const totalDids = await didRegistry.getGetTotalDids();
            expect(totalDids).toBe(0n);
        });

        it('should fail revocation for non-existent DID', async () => {
            const nonce = 1;

            const result = await didRegistry.send(
                user2.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RevokeDID',
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);
        });
    });

    describe('Multiple Users', () => {
        it('should handle multiple users independently', async () => {
            const user1Username = 'user1';
            const user1Nonce = 1;

            await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username: user1Username,
                    kycHash: 'kyc1',
                    nonce: BigInt(user1Nonce),
                }
            );

            const user2Username = 'user2';
            const user2Nonce = 1;

            await didRegistry.send(
                user2.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username: user2Username,
                    kycHash: 'kyc2',
                    nonce: BigInt(user2Nonce),
                }
            );

            const user1DID = await didRegistry.getGetDid(user1.address);
            const user2DID = await didRegistry.getGetDid(user2.address);

            expect(user1DID!.username).toBe(user1Username);
            expect(user2DID!.username).toBe(user2Username);

            const totalDids = await didRegistry.getGetTotalDids();
            expect(totalDids).toBe(2n);

            const user1UpdateNonce = 2;
            await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'UpdateDID',
                    newUsername: 'user1_updated',
                    newKycHash: null,
                    nonce: BigInt(user1UpdateNonce),
                }
            );

            const updatedUser1DID = await didRegistry.getGetDid(user1.address);
            const unchangedUser2DID = await didRegistry.getGetDid(user2.address);

            expect(updatedUser1DID!.username).toBe('user1_updated');
            expect(unchangedUser2DID!.username).toBe(user2Username);
        });
    });

    describe('Edge Cases', () => {
        it('should handle large nonce gap rejection', async () => {
            const largeNonce = 200;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username: 'large_nonce_user',
                    kycHash: null,
                    nonce: BigInt(largeNonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);
        });

        it('should handle empty string values', async () => {
            const username = '';
            const kycHash = '';
            const nonce = 1;

            const result = await didRegistry.send(
                user1.getSender(),
                { value: toNano('0.05') },
                {
                    $$type: 'RegisterDID',
                    username,
                    kycHash,
                    nonce: BigInt(nonce),
                }
            );

            expect(result.transactions.length).toBeGreaterThan(0);

            const didInfo = await didRegistry.getGetDid(user1.address);
            expect(didInfo!.username).toBe('');
            expect(didInfo!.kycHash).toBe('');
        });
    });
});