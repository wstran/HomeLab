import React from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { User, Calendar, Hash, Shield, Edit, Trash2 } from 'lucide-react';
import type { DIDInfo } from '@/types';
import { Address } from '@ton/core';

interface DIDInfoProps {
  did: DIDInfo;
  onEdit?: () => void;
  onRevoke?: () => void;
  loading?: boolean;
}

export const DIDInfoComponent: React.FC<DIDInfoProps> = ({
  did,
  onEdit,
  onRevoke,
  loading = false,
}) => {
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAddress = (address: string) => {
    if (address.length <= 16) return address;

    address = Address.parse(address).toString();

    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  };

  return (
    <Card title="DID Information" className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <Hash className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Address:</span>
            <span className="text-sm text-gray-900 dark:text-white font-mono">
              {formatAddress(did.address)}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <User className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Username:</span>
            <span className="text-sm text-gray-900 dark:text-white font-semibold">{did.username}</span>
          </div>

          {did.kycHash && (
            <div className="flex items-center space-x-2">
              <Shield className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">KYC Hash:</span>
              <span className="text-sm text-gray-900 dark:text-white font-mono">
                {did.kycHash.length > 20 ? `${did.kycHash.slice(0, 20)}...` : did.kycHash}
              </span>
            </div>
          )}

          {/* <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Created:</span>
            <span className="text-sm text-gray-900 dark:text-white">
              {formatDate(did.createdAt)}
            </span>
          </div> */}

          {/* <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Updated:</span>
            <span className="text-sm text-gray-900 dark:text-white">
              {formatDate(did.updatedAt)}
            </span>
          </div> */}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Status:</span>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200`}>
              Active
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Nonce:</span>
            <span className="text-sm text-gray-900 dark:text-white font-mono">
              {did.nonce}
            </span>
          </div>
        </div>
      </div>

      {(onEdit || onRevoke) && (
        <div className="flex space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          {onEdit && (
            <Button
              onClick={onEdit}
              variant="secondary"
              loading={loading}
              className="flex-1"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit DID
            </Button>
          )}

          {onRevoke && (
            <Button
              onClick={onRevoke}
              variant="danger"
              loading={loading}
              className="flex-1"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Revoke DID
            </Button>
          )}
        </div>
      )}
    </Card>
  );
};