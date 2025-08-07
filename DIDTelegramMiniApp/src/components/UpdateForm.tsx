import React, { useState } from 'react';
import { Card } from './Card';
import { Input } from './Input';
import { Button } from './Button';
import { Edit, AlertCircle, ArrowLeft } from 'lucide-react';
import type { UpdateDIDParams, DIDInfo } from '@/types';
import { UI_CONFIG } from '@/utils/constants';

interface UpdateFormProps {
  did: DIDInfo;
  onSubmit: (params: UpdateDIDParams) => void;
  onCancel: () => void;
  loading?: boolean;
  error?: string;
}

export const UpdateForm: React.FC<UpdateFormProps> = ({
  did,
  onSubmit,
  onCancel,
  loading = false,
  error,
}) => {
  const [formData, setFormData] = useState<UpdateDIDParams>({
    newUsername: did.username,
    newKycHash: did.kycHash || '',
  });

  const [validationErrors, setValidationErrors] = useState<{
    newUsername?: string;
    newKycHash?: string;
  }>({});

  const validateForm = (): boolean => {
    const errors: { newUsername?: string; newKycHash?: string } = {};

    // Validate username
    if (formData.newUsername && formData.newUsername.length < 3) {
      errors.newUsername = 'Username must be at least 3 characters';
    } else if (formData.newUsername && formData.newUsername.length > UI_CONFIG.maxUsernameLength) {
      errors.newUsername = `Username must be no more than ${UI_CONFIG.maxUsernameLength} characters`;
    } else if (formData.newUsername && !/^[a-zA-Z0-9_-]+$/.test(formData.newUsername)) {
      errors.newUsername = 'Username can only contain letters, numbers, underscores, and hyphens';
    }

    // Validate KYC hash (optional)
    if (formData.newKycHash && formData.newKycHash.length > UI_CONFIG.maxKycHashLength) {
      errors.newKycHash = `KYC hash must be no more than ${UI_CONFIG.maxKycHashLength} characters`;
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (validateForm()) {
      const updateParams: UpdateDIDParams = {};

      if (formData.newUsername && formData.newUsername !== did.username) {
        updateParams.newUsername = formData.newUsername.trim();
      }

      if (formData.newKycHash !== (did.kycHash || '')) {
        updateParams.newKycHash = formData.newKycHash?.trim() || undefined;
      }

      // Only submit if there are actual changes
      if (Object.keys(updateParams).length > 0) {
        onSubmit(updateParams);
      }
    }
  };

  const handleInputChange = (field: keyof UpdateDIDParams, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Clear validation error when user starts typing
    if (validationErrors[field as keyof typeof validationErrors]) {
      setValidationErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const hasChanges = () => {
    return formData.newUsername !== did.username ||
      formData.newKycHash !== (did.kycHash || '');
  };

  return (
    <Card title="Update DID" className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
          <AlertCircle className="w-4 h-4" />
          <span>Update your decentralized identity information</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="New Username"
            value={formData.newUsername || ''}
            onChange={(value) => handleInputChange('newUsername', value)}
            placeholder="Enter new username"
            error={validationErrors.newUsername}
            className="w-full"
          />

          <Input
            label="New KYC Hash (Optional)"
            value={formData.newKycHash || ''}
            onChange={(value) => handleInputChange('newKycHash', value)}
            placeholder="Enter new KYC verification hash"
            error={validationErrors.newKycHash}
            className="w-full"
          />

          {error && (
            <div className="flex items-center space-x-2 p-3 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg">
              <AlertCircle className="w-4 h-4 text-error-500" />
              <span className="text-sm text-error-700 dark:text-error-300">{error}</span>
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <Button
              onClick={onCancel}
              variant="secondary"
              disabled={loading}
              className="flex-1"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Cancel
            </Button>

            <Button

              loading={loading}
              disabled={loading || !hasChanges()}
              className="flex-1"
            >
              <Edit className="w-4 h-4 mr-2" />
              Update DID
            </Button>
          </div>
        </form>

        <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
          <p>• Leave fields unchanged if you don't want to update them</p>
          <p>• Username must be 3-50 characters long</p>
          <p>• Only letters, numbers, underscores, and hyphens are allowed</p>
          <p>• Changes will be permanently recorded on the TON blockchain</p>
        </div>
      </div>
    </Card>
  );
};