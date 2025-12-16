
import React from 'react';
import { useLocalization } from '../../hooks/useLocalization';

const LoadingSpinner: React.FC<{ text?: string }> = ({ text }) => {
  const { t } = useLocalization();
  const displayText = text || t('loadingText');
  
  return (
    <div className="flex flex-col items-center justify-center space-y-2">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-400"></div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{displayText}</p>
    </div>
  );
};

export default LoadingSpinner;
