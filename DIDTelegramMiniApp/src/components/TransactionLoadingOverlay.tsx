import React from 'react';
import { Clock, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

interface TransactionLoadingOverlayProps {
  isVisible: boolean;
  countdown: number;
  transactionType: 'register' | 'update' | 'revoke' | null;
  onClose?: () => void;
}

export const TransactionLoadingOverlay: React.FC<TransactionLoadingOverlayProps> = ({
  isVisible,
  countdown,
  transactionType,
  onClose,
}) => {
  if (!isVisible) return null;

  const getTransactionText = () => {
    switch (transactionType) {
      case 'register':
        return 'Registering DID';
      case 'update':
        return 'Updating DID';
      case 'revoke':
        return 'Revoking DID';
      default:
        return 'Processing Transaction';
    }
  };

  const getIcon = () => {
    switch (transactionType) {
      case 'register':
        return '🆔';
      case 'update':
        return '✏️';
      case 'revoke':
        return '🗑️';
      default:
        return '⚡';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-6xl mb-4 animate-bounce">
            {getIcon()}
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            {getTransactionText()}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Your transaction has been sent to the blockchain
          </p>
        </div>

        {/* Loading Animation */}
        <div className="flex items-center justify-center mb-6">
          <div className="relative">
            {/* Spinning loader */}
            <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />

            {/* Progress ring */}
            <svg className="absolute inset-0 w-12 h-12 transform -rotate-90">
              <circle
                cx="24"
                cy="24"
                r="20"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                className="text-gray-200 dark:text-gray-700"
              />
              <circle
                cx="24"
                cy="24"
                r="20"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                strokeDasharray={`${125.6}`}
                strokeDashoffset={`${125.6 - (125.6 * (15 - countdown)) / 15}`}
                className="text-blue-500 transition-all duration-1000 ease-linear"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Countdown */}
        <div className="text-center mb-6">
          <div className="flex items-center justify-center space-x-2 text-lg font-mono">
            <Clock className="w-5 h-5 text-blue-500" />
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {countdown}s
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Estimated confirmation time
          </p>
        </div>

        {/* Status Messages */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-medium text-gray-900 dark:text-white">Transaction Sent</p>
              <p className="text-gray-600 dark:text-gray-300">Successfully submitted to TON blockchain</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <Loader2 className="w-5 h-5 text-yellow-500 animate-spin flex-shrink-0" />
            <div className="text-sm">
              <p className="font-medium text-gray-900 dark:text-white">Processing</p>
              <p className="text-gray-600 dark:text-gray-300">Waiting for network confirmation</p>
            </div>
          </div>
        </div>

        {/* Tips */}
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-gray-600 dark:text-gray-300">
              <p className="font-medium mb-1">💡 Tips:</p>
              <ul className="space-y-1">
                <li>• Keep this page open until confirmation</li>
                <li>• Transaction may complete before countdown ends</li>
                <li>• Check your wallet for transaction status</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Optional close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="w-full mt-4 px-4 py-2 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
          >
            Close (continue in background)
          </button>
        )}
      </div>
    </div>
  );
};
