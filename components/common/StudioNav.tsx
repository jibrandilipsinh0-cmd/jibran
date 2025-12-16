
import React from 'react';
import { useLocalization } from '../../hooks/useLocalization';
import { View } from '../../types';

interface StudioNavProps {
  activeView: View;
  setActiveView: (view: View) => void;
}

const StudioNav: React.FC<StudioNavProps> = ({ activeView, setActiveView }) => {
  const { t } = useLocalization();

  const tabs: { id: View; label: string }[] = [
    { id: 'visualize', label: t('studioGenerate') },
    { id: 'edit', label: t('studioEdit') },
    { id: 'animate', label: t('studioAnimate') },
  ];

  return (
    <div className="flex justify-center mb-6 px-4">
      <div className="bg-gray-200 dark:bg-gray-700 p-1 rounded-full flex space-x-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveView(tab.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
              activeView === tab.id
                ? 'bg-white dark:bg-gray-600 text-indigo-600 dark:text-indigo-300 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default StudioNav;
