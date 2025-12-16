
import React, { useState } from 'react';
import { useLocalization } from '../../hooks/useLocalization';

interface SubscriptionModalProps {
  onClose: () => void;
  onSubscribe: () => void;
}

const SubscriptionModal: React.FC<SubscriptionModalProps> = ({ onClose, onSubscribe }) => {
  const { t } = useLocalization();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annually'>('annually');

  const premiumFeatures = [
    t('premiumModalFeature1'),
    t('premiumModalFeature2'),
    t('premiumModalFeature3'),
    t('premiumModalFeature4'),
    t('premiumModalFeature5')
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-5 max-w-sm w-full transform transition-all duration-300 scale-95 hover:scale-100">
        <div className="text-center">
            <span className="text-3xl">✨</span>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1">{t('premiumModalTitle')}</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{t('premiumGoPremiumDesc')}</p>

          <ul className="text-left my-4 space-y-2">
            {premiumFeatures.map((feature, index) => (
                <li key={index} className="flex items-center text-sm">
                    <svg className="w-4 h-4 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                    <span className="text-gray-700 dark:text-gray-200">{feature}</span>
                </li>
            ))}
          </ul>
        </div>
        
        <div className="mt-4 space-y-2">
            <h4 className="text-xs font-semibold text-center text-gray-600 dark:text-gray-400 uppercase">{t('premiumModalChoosePlan')}</h4>
            <div className="flex flex-col space-y-2">
                <button
                    onClick={() => setSelectedPlan('annually')}
                    className={`relative text-left p-3 w-full border-2 rounded-lg transition-colors ${selectedPlan === 'annually' ? 'border-indigo-500 bg-indigo-50 dark:bg-gray-700' : 'border-gray-300 dark:border-gray-600 hover:border-indigo-400'}`}
                >
                    <span className="absolute top-2 right-2 text-[10px] font-bold bg-yellow-400 text-yellow-900 px-1.5 py-0.5 rounded-full">{t('premiumModalSaveAnually')}</span>
                    <p className="font-bold text-sm">{t('premiumModalAnnually')}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-300">{t('premiumModalPriceAnnually')}</p>
                </button>
                 <button
                    onClick={() => setSelectedPlan('monthly')}
                    className={`p-3 w-full border-2 rounded-lg transition-colors text-left ${selectedPlan === 'monthly' ? 'border-indigo-500 bg-indigo-50 dark:bg-gray-700' : 'border-gray-300 dark:border-gray-600 hover:border-indigo-400'}`}
                >
                    <p className="font-bold text-sm">{t('premiumModalMonthly')}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-300">{t('premiumModalPriceMonthly')}</p>
                </button>
            </div>
        </div>


        <div className="mt-5 flex flex-col space-y-2">
          <button
            onClick={onSubscribe}
            className="w-full bg-indigo-500 text-white font-semibold py-2.5 px-4 rounded-lg hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-800 transition-transform transform hover:scale-105 text-sm"
          >
            {t('premiumModalSubscribe')} ({selectedPlan === 'monthly' ? t('premiumModalPriceMonthly') : t('premiumModalPriceAnnually')})
          </button>
          <button
            onClick={onClose}
            className="w-full bg-transparent text-gray-500 dark:text-gray-400 font-medium py-2 px-4 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none transition text-sm"
          >
            {t('apiKeyModalCancel')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionModal;
