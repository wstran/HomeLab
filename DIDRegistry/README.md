# 🔐 Decentralized Identity (DID) Registry on TON Blockchain

## Smart Contract Implementation

This folder contains the **Tact-based smart contract** implementation for the Decentralized Identity (DID) system on TON blockchain. The contract enables users to register, update, and revoke their decentralized identities using **address-based authentication**.

### 🎯 Core Features

- **On-chain Registration**: Register a DID with username and optional KYC hash
- **Address-based Authentication**: Verify identity ownership via TON's native `sender()` mechanism
- **Identity Management**: Update username or KYC hash; revoke a DID
- **Public Querying**: Retrieve DID information via getter methods
- **Security**: Nonce-based replay protection and blockchain-level authentication

---

## 🏗️ Contract Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   User Wallet   │────▶│  DID Registry    │────▶│   TON Blockchain │
│   (Address)     │     │   (Tact/TON)     │     │   (Storage)      │
└─────────────────┘     └──────────────────┘     └─────────────────┘
         │                        │                        │
         │                        │                        ▼
         │                        │               ┌─────────────────┐
         │                        │               │  Address-based  │
         │                        └──────────────▶│  Verification   │
         │                                        │  & Storage      │
         └───────────────────────────────────────▶│                 │
                                                  └─────────────────┘
```

### Data Structure

```typescript
struct DIDInfo {
    owner: Address;        // TON address as unique identifier
    username: String;      // Human-readable identifier
    kycHash: String?;      // Optional KYC verification hash
    createdAt: Int;        // Registration timestamp
    updatedAt: Int;        // Last update timestamp
    nonce: Int;           // Replay attack protection
}
```

### Storage Layout

```typescript
contract DIDRegistry with Deployable {
    dids: map<Address, DIDInfo>;        // DID data storage
    userNonces: map<Address, Int>;      // Nonce tracking per user
    totalDIDs: Int as uint32;           // Total registered DIDs
}
```

---

## 🚀 Quick Start

### Prerequisites

```bash
# Install Node.js dependencies
npm install

# Install TON development tools (optional)
npm install -g @ton/blueprint
```

### Environment Setup

Create a `.env` file with the following variables:

```bash
# Wallet configuration
WALLET_MNEMONIC="your wallet mnemonic phrase here"
WALLET_ADDRESS="your wallet address here"
WALLET_VERSION="v4r2"

# Contract configuration (after deployment)
CONTRACT_ADDRESS="deployed contract address here"
```

### Deploy Contract

```bash
# Deploy to testnet
npm run start deployRegistry
```

### Interact with Contract

```bash
# Register a DID
npm run start interactRegistry register "username" "kyc_hash_optional"

# Update DID
npm run start interactRegistry update "new_username" "new_kyc_hash"

# Query DID info
npm run start interactRegistry query

# Revoke DID
npm run start interactRegistry revoke
```

---

## 📋 Smart Contract Interface

### Messages

#### RegisterDID
```typescript
{
    username: string;
    kycHash?: string | null;
    nonce: bigint;
}
```

#### UpdateDID
```typescript
{
    newUsername?: string | null;
    newKycHash?: string | null;
    nonce: bigint;
}
```

#### RevokeDID
```typescript
{
    nonce: bigint;
}
```

### Getter Functions

#### With Address Parameter
- **`getTotalDids()`**: Returns total number of registered DIDs
- **`getDid(address)`**: Returns DID information for given address
- **`getDidUsername(address)`**: Returns username for given address
- **`getDidKycHash(address)`**: Returns KYC hash for given address
- **`getDidCreatedAt(address)`**: Returns creation timestamp for given address
- **`getUserNonce(address)`**: Returns current nonce for given address

---

## 🔒 Security Implementation

### Address-based Authentication Architecture

**Why Address-based Authentication Instead of Public Key Verification?**

The implementation uses address-based authentication as a deliberate architectural choice based on TON blockchain's fundamental design principles:

1. **TON Native Security Model**: TON blockchain is fundamentally designed around address-based authentication. The `sender()` function provides native, blockchain-level verification of transaction originators, eliminating the need for additional cryptographic layers.

2. **Security Inheritance**: Address-based authentication inherits TON's comprehensive security model:
   - Native replay attack protection through blockchain-level transaction ordering
   - Built-in double-spending prevention mechanisms
   - Automatic transaction validation at the consensus level
   - Integration with TON's advanced sharding and validator network

3. **Operational Efficiency**: Public key verification would introduce:
   - Additional Ed25519 signature verification operations
   - Increased computational overhead per transaction
   - Complex state management for key storage and rotation
   - Higher gas costs for cryptographic operations
   - Additional attack vectors (key compromise, signature replay)

4. **Scalability Benefits**: For mass adoption:
   - Linear scaling with TON's native throughput
   - No cryptographic bottlenecks
   - Reduced key management complexity
   - Lower operational costs

### Nonce Protection System

```typescript
const MAX_NONCE_GAP: Int = 100;

fun validateAndGetNonce(owner: Address, expectedNonce: Int): Int {
    let storedNonce: Int? = self.userNonces.get(owner);
    let currentNonce: Int = 0;
    if (storedNonce != null) {
        currentNonce = storedNonce!!;
    }

    require(expectedNonce == currentNonce + 1, "Invalid nonce");
    require(expectedNonce <= currentNonce + MAX_NONCE_GAP, "Nonce gap too large");

    return currentNonce + 1;
}
```

### Multi-layered Security Architecture

1. **Blockchain-level Security**:
   - TON's native consensus and validation mechanisms
   - Automatic transaction ordering and validation
   - Integration with TON's sharding architecture

2. **Contract-level Security**:
   - Address-based ownership verification
   - Immutable ownership binding through address association
   - Atomic transaction operations

3. **Transaction-level Security**:
   - Sequential nonce validation prevents replay attacks
   - Nonce gap protection (MAX_NONCE_GAP = 100) prevents abuse
   - Automatic nonce management per user address

4. **State Management Security**:
   - Event emission for external monitoring and indexing
   - Gas-optimized storage patterns
   - Input validation and sanitization

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage
```

### Test Coverage

- ✅ Contract deployment
- ✅ DID registration (with/without KYC)
- ✅ DID updates (username, KYC hash, both)
- ✅ DID revocation
- ✅ Multiple user scenarios
- ✅ Edge cases (invalid nonce, non-existent DID)
- ✅ Getter function validation

---

## 🔧 Development

### Build

```bash
# Build contracts
npm run build
```

### Scripts

- **`deployRegistry.ts`**: Deploy the DID Registry contract
- **`interactRegistry.ts`**: Interact with deployed contract (register, update, revoke, query)

### Contract Events

```typescript
message(0x1001) DIDRegistered {
    owner: Address;
    username: String;
    kycHash: String?;
    timestamp: Int;
}

message(0x1002) DIDUpdated {
    owner: Address;
    username: String;
    kycHash: String?;
    timestamp: Int;
}

message(0x1003) DIDRevoked {
    owner: Address;
    username: String;
    kycHash: String?;
    timestamp: Int;
}
```

---

## 📊 Gas Optimization

### Design Decisions for Efficiency

1. **Minimal Storage**: Only essential data stored on-chain
2. **Efficient Data Structures**: Optimized map usage for DID storage
3. **Batch Operations**: Single transaction for multiple updates
4. **Nonce Caching**: Reduces redundant storage operations

### Gas Costs (Estimated)

- **DID Registration**: ~0.05 TON
- **DID Update**: ~0.03 TON
- **DID Revocation**: ~0.02 TON
- **DID Query**: ~0.001 TON (read operation)

---

## 🚀 Deployment

### Testnet Deployment

```bash
# Deploy to TON testnet
npm run start deployRegistry
```

**Contract Address**: `EQBePkNAkJIwq3nO7wkb3aGwzFWNT5PoUHQjwhVaRsV2Gk7r`

### Verification

The contract is verified and can be viewed on:
- [TonViewer Testnet](https://testnet.tonviewer.com/EQBePkNAkJIwq3nO7wkb3aGwzFWNT5PoUHQjwhVaRsV2Gk7r)
- [TonScan Testnet](https://testnet.tonscan.org/address/EQBePkNAkJIwq3nO7wkb3aGwzFWNT5PoUHQjwhVaRsV2Gk7r)