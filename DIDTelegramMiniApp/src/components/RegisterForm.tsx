import React, { useState } from 'react';
import { Card } from './Card';
import { Input } from './Input';
import { Button } from './Button';
import { User, AlertCircle } from 'lucide-react';
import type { RegisterDIDParams } from '@/types';
import { UI_CONFIG } from '@/utils/constants';

interface RegisterFormProps {
  onSubmit: (params: RegisterDIDParams) => void;
  loading?: boolean;
  error?: string;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({
  onSubmit,
  loading = false,
  error,
}) => {
  const [formData, setFormData] = useState<RegisterDIDParams>({
    username: '',
    kycHash: '',
  });

  const [validationErrors, setValidationErrors] = useState<{
    username?: string;
    kycHash?: string;
  }>({});

  const validateForm = (): boolean => {
    const errors: { username?: string; kycHash?: string } = {};

    // Validate username
    if (!formData.username.trim()) {
      errors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      errors.username = 'Username must be at least 3 characters';
    } else if (formData.username.length > UI_CONFIG.maxUsernameLength) {
      errors.username = `Username must be no more than ${UI_CONFIG.maxUsernameLength} characters`;
    } else if (!/^[a-zA-Z0-9_-]+$/.test(formData.username)) {
      errors.username = 'Username can only contain letters, numbers, underscores, and hyphens';
    }

    // Validate KYC hash (optional)
    if (formData.kycHash && formData.kycHash.length > UI_CONFIG.maxKycHashLength) {
      errors.kycHash = `KYC hash must be no more than ${UI_CONFIG.maxKycHashLength} characters`;
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (validateForm()) {
      onSubmit({
        username: formData.username.trim(),
        kycHash: formData.kycHash?.trim() || undefined,
      });
    }
  };

  const handleInputChange = (field: keyof RegisterDIDParams, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Clear validation error when user starts typing
    if (validationErrors[field as keyof typeof validationErrors]) {
      setValidationErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <Card title="Register New DID" className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
          <AlertCircle className="w-4 h-4" />
          <span>Create your decentralized identity on TON blockchain</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Username"
            value={formData.username}
            onChange={(value) => handleInputChange('username', value)}
            placeholder="Enter your username (e.g., john_doe)"
            required
            error={validationErrors.username}
            className="w-full"
          />

          <Input
            label="KYC Hash (Optional)"
            value={formData.kycHash || ''}
            onChange={(value) => handleInputChange('kycHash', value)}
            placeholder="Enter KYC verification hash (optional)"
            error={validationErrors.kycHash}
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

              loading={loading}
              disabled={loading}
              className="flex-1"
            >
              <User className="w-4 h-4 mr-2" />
              Register DID
            </Button>
          </div>
        </form>

        <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
          <p>• Username must be 3-50 characters long</p>
          <p>• Only letters, numbers, underscores, and hyphens are allowed</p>
          <p>• KYC hash is optional but recommended for verification</p>
          <p>• Your DID will be permanently stored on the TON blockchain</p>
        </div>
      </div>
    </Card>
  );
};