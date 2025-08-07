# 🧐 Homelab Project – Wilson Tran

## Decentralized Identity (DID) on TON via Broxus Ecosystem

---

### 📋 Project Information

* **Candidate:** Wilson Tran ([wilsontran@ronus.io](mailto:wilsontran@ronus.io))
* **Position Applied:** Blockchain Engineer / Smart Contract Developer – Broxus Ecosystem
* **Objective:** Design and implement a prototype DID system using TON smart contracts and Broxus infrastructure, enabling users to register, verify, and update decentralized identity.

---

### 🌟 Project Overview

This project implements a **Decentralized Identity (DID)** platform on TON blockchain that enables:

* **On-chain identity registration** (username, optional KYC hash)
* **Address-based ownership verification** via TON's native sender() mechanism
* **Update & revoke identity** by the DID owner
* **Telegram Mini App interface** for user interaction
* Smart contracts using **Tact**, integrated with **Broxus SDK** (ton-core, tonconnect)

---

### 🛠️ Architecture Overview

```
+--------------------+      +----------------------+
|  Telegram Mini App |<---->|   TonConnect Wallet  |
| (React/TypeScript) |      +----------------------+
|                    |                ^
|                    |                |
|                    |        +------------------+
|                    |<-------| Broxus SDK (ton.js)|
+--------------------+        +------------------+
         |
         v
+----------------------------+
|    Smart Contract (DID)    |   ◇─ Tact Language
|  - Register DID            |
|  - Update / Revoke DID     |
|  - Verify DID ownership    |
+----------------------------+
         |
         v
+----------------------------+
|  TON Blockchain (Testnet) |
+----------------------------+
```

---

### 🏗️ Technical Implementation Decisions

#### Smart Contract Design Philosophy

**Why Address-based Authentication Instead of Public Key Verification?**

The choice of address-based authentication over public key verification represents a deliberate architectural decision based on TON blockchain's fundamental design principles and practical considerations:

1. **TON Blockchain Native Architecture**: TON blockchain is fundamentally designed around address-based authentication. The `sender()` function in TON smart contracts provides native, blockchain-level verification of transaction originators. This approach aligns with TON's architectural philosophy of leveraging blockchain-native mechanisms rather than implementing additional cryptographic layers.

2. **Security Model Alignment**: Address-based authentication inherits TON's robust security model, which includes:
   - Native replay attack protection through blockchain-level transaction ordering
   - Built-in double-spending prevention mechanisms
   - Automatic transaction validation at the consensus level
   - Integration with TON's advanced sharding and validator network

3. **Operational Efficiency**: Implementing public key verification would require:
   - Additional cryptographic operations (Ed25519 signature verification)
   - Increased computational overhead per transaction
   - More complex state management for key storage and rotation
   - Higher gas costs for cryptographic operations
   - Additional attack vectors (key compromise, signature replay)

4. **Scalability Considerations**: For a DID system designed for mass adoption:
   - Address-based authentication scales linearly with TON's native throughput
   - No additional cryptographic bottlenecks
   - Reduced complexity in key management infrastructure
   - Lower operational costs for end users

5. **Developer Experience**: Address-based authentication provides:
   - Simpler integration with existing TON wallets
   - Reduced complexity in frontend implementations
   - Better compatibility with TON's ecosystem tools
   - Easier debugging and transaction tracing

#### Data Structure Design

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

**Design Rationale:**
- **Address as Primary Key**: Leverages TON's address system for unique identification
- **Optional KYC Hash**: Supports regulatory compliance without mandatory KYC
- **Timestamp Tracking**: Enables audit trails and temporal analysis
- **Nonce Integration**: Provides additional security layer for transaction ordering

#### Security Architecture

1. **Multi-layered Security Model**:
   - **Blockchain-level**: TON's native consensus and validation mechanisms
   - **Contract-level**: Address-based ownership verification
   - **Transaction-level**: Nonce-based replay protection
   - **Application-level**: Input validation and sanitization

2. **Nonce Protection System**:
   - Sequential nonce validation prevents transaction replay attacks
   - Nonce gap protection (MAX_NONCE_GAP = 100) prevents abuse
   - Automatic nonce management per user address
   - Integration with TON's transaction ordering mechanisms

3. **State Management Security**:
   - Immutable ownership verification through address binding
   - Atomic transaction operations prevent partial state updates
   - Event emission for external monitoring and indexing
   - Gas-optimized storage patterns for cost efficiency

---

### 📅 Feature Implementation Status

#### Smart Contract (Tact) ✅

* [x] `registerDID(address, string username, string kycHash?)`
* [x] `updateDID(string newData)`
* [x] `revokeDID()`
* [x] `getDID(address)` – return current DID data
* [x] Address-based verification for user ownership

#### Telegram Mini App ✅

* [x] DID registration form (with TonConnect)
* [x] View own DID info
* [x] Update/revoke DID
* [x] Real-time transaction status
* [x] Responsive UI with TailwindCSS

#### Broxus Integration ✅

* [x] Use **tonconnect** to connect wallet
* [x] Deploy contract to **testnet**
* [x] Integrate with **Tonkeeper** and other TON wallets

---

### 🚀 Project Structure

```
HomeLab/
├── README.md                    # This file - Project overview
├── DIDRegistry/                 # Smart Contract Implementation
│   ├── contracts/
│   │   └── registry.tact       # Main DID contract
│   ├── scripts/
│   │   ├── deployRegistry.ts   # Deployment script
│   │   └── interactRegistry.ts # Interaction script
│   ├── tests/                  # Unit tests
│   └── README.md              # Contract-specific documentation
└── DIDTelegramMiniApp/         # Frontend Implementation
    ├── src/
    │   ├── components/         # React components
    │   ├── hooks/             # Custom hooks
    │   └── utils/             # Utility functions
    ├── public/                # Static assets
    └── README.md             # App-specific documentation
```

---

### 🧪 Deliverables

* ✅ Smart contract source code (Tact) - [DIDRegistry](./DIDRegistry/)
* ✅ Deployed contract address (testnet): `EQBePkNAkJIwq3nO7wkb3aGwzFWNT5PoUHQjwhVaRsV2Gk7r`
* ✅ GitHub repository with full code
* ✅ Telegram Mini App interface - [DIDTelegramMiniApp](./DIDTelegramMiniApp/)
* ✅ **Live Demo**: [Try the Telegram Mini App](https://t.me/did_mini_bot/did)
* ✅ README with setup instructions and technical explanation

---

### 🔒 Security Considerations

1. **Address-based Authentication**: Leverages TON's native security mechanisms
2. **Nonce Protection**: Prevents replay attacks with sequential validation
3. **Gas Optimization**: Efficient contract design for cost-effective operations
4. **Blockchain-level Security**: Inherits TON's robust security model

---

### 📊 Evaluation Criteria Alignment

| Area                    | Weight | Implementation Status |
| ----------------------- | ------ | -------------------- |
| Smart contract logic    | 30%    | ✅ Complete (Tact)   |
| Broxus/TonConnect usage | 20%    | ✅ Complete          |
| UX & interaction flow   | 20%    | ✅ Complete (Telegram Mini App) |
| Security considerations | 15%    | ✅ Complete (Address-based + Nonce) |
| Code quality + Docs     | 15%    | ✅ Complete          |

---

### 📤 Submission Format

```
Subject: [DID Prototype – Broxus] – Wilson Tran

Content:
- GitHub repo: https://github.com/wstran/HomeLab
- Contract address on testnet: EQBePkNAkJIwq3nO7wkb3aGwzFWNT5PoUHQjwhVaRsV2Gk7r
- Live demo: https://t.me/did_mini_bot/did
- Demo video: https://youtu.be/puIkUvUR7-g
- Design summary & lessons learned: See technical implementation section above
```

---

### 📞 Contact Information

* **Name**: Wilson Tran
* **Email**: [wilsontran@ronus.io](mailto:wilsontran@ronus.io)
* **Submission Date**: August 7, 2025

---

> 📌 For detailed implementation instructions and technical documentation, please refer to the respective folders:
> - [DIDRegistry](./DIDRegistry/) - Smart Contract Implementation
> - [DIDTelegramMiniApp](./DIDTelegramMiniApp/) - Frontend Application

