
import React from 'react';
import { useLocalization } from '../../hooks/useLocalization';

interface ApiKeyModalProps {
  onSelectKey: () => void;
  onClose: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onSelectKey, onClose }) => {
  const { t } = useLocalization();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full transform transition-all duration-300 scale-95 hover:scale-100">
        <div className="text-center">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('apiKeyModalTitle')}</h3>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            {t('apiKeyModalDescription')}
          </p>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            For more details, see the <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">{t('apiKeyModalBillingLink')}</a>.
          </p>
        </div>
        <div className="mt-6 flex flex-col space-y-3">
          <button
            onClick={onSelectKey}
            className="w-full bg-indigo-500 text-white font-semibold py-3 px-4 rounded-lg hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-800 transition-transform transform hover:scale-105"
          >
            {t('apiKeyModalSelect')}
          </button>
          <button
            onClick={onClose}
            className="w-full bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200 font-semibold py-3 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 focus:ring-offset-gray-800 transition"
          >
            {t('apiKeyModalCancel')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;
