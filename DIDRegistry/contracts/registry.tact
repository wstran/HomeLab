import "@stdlib/deploy";

// Events for important operations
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

struct DIDInfo {
    owner: Address;
    username: String;
    kycHash: String?;
    createdAt: Int;
    updatedAt: Int;
    nonce: Int;
}

message RegisterDID {
    username: String;
    kycHash: String?;
    nonce: Int;
}

message UpdateDID {
    newUsername: String?;
    newKycHash: String?;
    nonce: Int;
}

message RevokeDID {
    nonce: Int;
}

const MAX_NONCE_GAP: Int = 100;

contract DIDRegistry with Deployable {
    dids: map<Address, DIDInfo>;
    userNonces: map<Address, Int>;
    totalDIDs: Int as uint32;

    init() {
        self.totalDIDs = 0;
    }

    fun requireExistDID(owner: Address): DIDInfo {
        let did: DIDInfo? = self.dids.get(owner);

        require(did != null, "DID does not exist");

        return did!!;
    }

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

    receive(msg: RegisterDID) {
        let owner = sender();

        let did: DIDInfo? = self.dids.get(owner);

        require(did == null, "DID already exists");

        let nonce = self.validateAndGetNonce(owner, msg.nonce);

        let nowTime = now();

        let newDID: DIDInfo = DIDInfo {
            owner,
            username: msg.username,
            kycHash: msg.kycHash,
            createdAt: nowTime,
            updatedAt: nowTime,
            nonce,
        };

        self.dids.set(owner, newDID);

        self.userNonces.set(owner, nonce);

        self.totalDIDs += 1;

        emit(DIDRegistered {
            owner,
            username: msg.username,
            kycHash: msg.kycHash,
            timestamp: nowTime,
        }.toCell());

        self.reply("DID registered successfully".asComment());
    }

    receive(msg: UpdateDID) {
        let owner = sender();

        let did: DIDInfo = self.requireExistDID(owner);

        let nonce = self.validateAndGetNonce(did.owner, msg.nonce);

        if (msg.newUsername != null) {
            did.username = msg.newUsername!!;
        }

        if (msg.newKycHash != null) {
            did.kycHash = msg.newKycHash;
        }

        let nowTime = now();

        did.updatedAt = nowTime;

        did.nonce = nonce;

        self.dids.set(did.owner, did);

        self.userNonces.set(did.owner, nonce);

        emit(DIDUpdated {
            owner: did.owner,
            username: did.username,
            kycHash: did.kycHash,
            timestamp: nowTime,
        }.toCell());

        self.reply("DID updated successfully".asComment());
    }

    receive(msg: RevokeDID) {
        let owner = sender();

        let did: DIDInfo = self.requireExistDID(owner);

        let nonce = self.validateAndGetNonce(did.owner, msg.nonce);

        let nowTime = now();

        did.updatedAt = nowTime;

        did.nonce = nonce;

        self.dids.del(did.owner);

        self.userNonces.del(did.owner);

        self.totalDIDs -= 1;

        emit(DIDRevoked {
            owner: did.owner,
            username: did.username,
            kycHash: did.kycHash,
            timestamp: nowTime,
        }.toCell());

        self.reply("DID revoked successfully".asComment());
    }

    get fun getTotalDids(): Int {
        return self.totalDIDs;
    }

    get fun getDid(owner: Address): DIDInfo? {
        return self.dids.get(owner);
    }

    get fun getDidUsername(owner: Address): String? {
        let did: DIDInfo? = self.dids.get(owner);

        if (did != null) {
            return did!!.username;
        } else {
            return null;
        }
    }

    get fun getDidKycHash(owner: Address): String? {
        let did: DIDInfo? = self.dids.get(owner);

        if (did != null) {
            return did!!.kycHash;
        } else {
            return null;
        }
    }

    get fun getDidCreatedAt(owner: Address): Int? {
        let did: DIDInfo? = self.dids.get(owner);

        if (did != null) {
            return did!!.createdAt;
        } else {
            return null;
        }
    }

    get fun getUserNonce(owner: Address): Int {
        let storedNonce: Int? = self.userNonces.get(owner);

        if (storedNonce != null) {
            return storedNonce!!;
        }

        return 0;
    }

    bounced(src: bounced<RegisterDID>) {
        self.reply("Registration failed: bounced message".asComment());
    }

    bounced(src: bounced<UpdateDID>) {
        self.reply("Update failed: bounced message".asComment());
    }

    bounced(src: bounced<RevokeDID>) {
        self.reply("Revocation failed: bounced message".asComment());
    }
}
