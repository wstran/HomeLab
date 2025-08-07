import { CONTRACT_ADDRESSES } from '@/utils/constants';
import {
  Address,
  beginCell,
  Builder,
  Cell,
  Contract,
  contractAddress,
  ContractProvider,
  Sender,
  SendMode,
  TupleBuilder,
} from '@ton/core';
import { TonClient } from '@ton/ton';
import { toUserFriendlyAddress } from '@tonconnect/ui-react';

export type DIDConfig = {
  owner: Address;
};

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

export function didConfigToCell(config: DIDConfig): Cell {
  return beginCell().storeAddress(config.owner).endCell();
}

export default class DIDRegistry implements Contract {
  constructor(readonly address: Address, readonly init?: { code: Cell; data: Cell }) { }

  static createFromAddress(address: Address) {
    return new DIDRegistry(address);
  }

  static createFromConfig(config: DIDConfig, code: Cell, workchain = 0) {
    const data = didConfigToCell(config);
    const init = { code, data };
    return new DIDRegistry(contractAddress(workchain, init), init);
  }

  async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
    await provider.internal(via, {
      value,
      sendMode: SendMode.PAY_GAS_SEPARATELY,
      body: beginCell().endCell(),
    });
  }

  async sendRegister(
    provider: ContractProvider,
    via: Sender,
    opts: {
      username: string;
      kycHash?: string | null;
      nonce: bigint;
      value: bigint;
    }
  ) {
    const body = (builder: Builder) => {
      // 32-bit opcode for RegisterDID
      builder.storeUint(3714630538, 32);
      builder.storeStringRefTail(opts.username);
      if (opts.kycHash !== null && opts.kycHash !== undefined) {
        builder.storeBit(true).storeStringRefTail(opts.kycHash);
      } else {
        builder.storeBit(false);
      }
      builder.storeInt(opts.nonce, 257);
    };

    await provider.internal(via, {
      value: opts.value,
      sendMode: SendMode.PAY_GAS_SEPARATELY,
      bounce: true,
      body: beginCell().store(body).endCell(),
    });
  }

  async sendUpdate(
    provider: ContractProvider,
    via: Sender,
    opts: {
      newUsername?: string | null;
      newKycHash?: string | null;
      nonce: bigint;
      value: bigint;
    }
  ) {
    const body = (builder: Builder) => {
      // 32-bit opcode for UpdateDID
      builder.storeUint(668551023, 32);

      // Store newUsername as optional string ref
      if (opts.newUsername !== null && opts.newUsername !== undefined) {
        builder.storeBit(true).storeStringRefTail(opts.newUsername);
      } else {
        builder.storeBit(false);
      }

      // Store newKycHash as optional string ref
      if (opts.newKycHash !== null && opts.newKycHash !== undefined) {
        builder.storeBit(true).storeStringRefTail(opts.newKycHash);
      } else {
        builder.storeBit(false);
      }

      builder.storeInt(opts.nonce, 257);
    };

    await provider.internal(via, {
      value: opts.value,
      sendMode: SendMode.PAY_GAS_SEPARATELY,
      bounce: true,
      body: beginCell().store(body).endCell(),
    });
  }

  async sendRevoke(
    provider: ContractProvider,
    via: Sender,
    opts: {
      nonce: bigint;
      value: bigint;
    }
  ) {
    const body = (builder: Builder) => {
      // 32-bit opcode for RevokeDID
      builder.storeUint(455025176, 32);
      builder.storeInt(opts.nonce, 257);
    };

    await provider.internal(via, {
      value: opts.value,
      sendMode: SendMode.PAY_GAS_SEPARATELY,
      bounce: true,
      body: beginCell().store(body).endCell(),
    });
  }

  // Getter methods
  async getGetUserNonce(provider: ContractProvider, owner: Address) {
    try {
      const result = await provider.get('getUserNonce', [
        { type: 'slice', cell: beginCell().storeAddress(owner).endCell() }
      ]);
      return result.stack.readNumber();
    } catch (error) {
      console.error('Error in getGetUserNonce:', error);
      throw error;
    }
  }

  async getGetDid(_provider: ContractProvider, owner: Address) {
    try {
      const provider = new TonClient({
        endpoint: 'https://testnet.toncenter.com/api/v2/jsonRPC',
      });

      const builder = new TupleBuilder();

      builder.writeAddress(owner);

      const contractAddress = CONTRACT_ADDRESSES.testnet;
      if (!contractAddress) {
        throw new Error('CONTRACT_ADDRESS environment variable is required');
      }

      const reader = (await provider.provider(Address.parseFriendly(contractAddress).address).get('getDid', builder.build())).stack;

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
    } catch (error) {
      console.error('Error in getGetDid:', error);
      throw error;
    }
  }

  async getGetDidUsername(provider: ContractProvider, owner: Address) {
    try {
      const result = await provider.get('getDidUsername', [
        { type: 'slice', cell: beginCell().storeAddress(owner).endCell() }
      ]);
      return result.stack.readStringOpt();
    } catch (error) {
      console.error('Error in getGetDidUsername:', error);
      throw error;
    }
  }

  async getGetDidKycHash(provider: ContractProvider, owner: Address) {
    try {
      const result = await provider.get('getDidKycHash', [
        { type: 'slice', cell: beginCell().storeAddress(owner).endCell() }
      ]);
      return result.stack.readStringOpt();
    } catch (error) {
      console.error('Error in getGetDidKycHash:', error);
      throw error;
    }
  }

  async getGetDidCreatedAt(provider: ContractProvider, owner: Address) {
    try {
      const result = await provider.get('getDidCreatedAt', [
        { type: 'slice', cell: beginCell().storeAddress(owner).endCell() }
      ]);
      return result.stack.readBigNumberOpt();
    } catch (error) {
      console.error('Error in getGetDidCreatedAt:', error);
      throw error;
    }
  }

  async getGetTotalDids(provider: ContractProvider) {
    try {
      const result = await provider.get('getTotalDids', []);
      return result.stack.readNumber();
    } catch (error) {
      console.error('Error in getGetTotalDids:', error);
      throw error;
    }
  }
}