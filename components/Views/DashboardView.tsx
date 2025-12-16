
import React, { useState, useEffect } from 'react';
import { useLocalization } from '../../hooks/useLocalization';
import { useSubscription } from '../../hooks/useSubscription';
import { useAuth } from '../../hooks/useAuth';
import SubscriptionModal from '../common/SubscriptionModal';
import { View } from '../../types';

interface DashboardViewProps {
    setActiveView: (view: View) => void;
}

const DashboardView: React.FC<DashboardViewProps> = ({ setActiveView }) => {
  const { t, locale, setLocale } = useLocalization();
  const { isPremium, subscribe } = useSubscription();
  const { currentUser, logout } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [startDate, setStartDate] = useState<Date | null>(() => {
    if (!currentUser) return null;
    const savedDate = localStorage.getItem(`sobrietyStartDate_${currentUser.email}`);
    return savedDate ? new Date(savedDate) : null;
  });
  const [daysSober, setDaysSober] = useState(0);

  useEffect(() => {
    if (startDate && currentUser) {
      const today = new Date();
      // Reset time to midnight to count full days
      const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const diffTime = end.getTime() - start.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      setDaysSober(diffDays);
      localStorage.setItem(`sobrietyStartDate_${currentUser.email}`, startDate.toISOString());
    } else if (currentUser){
        localStorage.removeItem(`sobrietyStartDate_${currentUser.email}`);
        setDaysSober(0);
    }
  }, [startDate, currentUser]);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      setStartDate(new Date(e.target.value));
    } else {
      setStartDate(null);
    }
  };

  const handleSubscribe = () => {
    subscribe();
    setIsModalOpen(false);
  };

  const PremiumBadge: React.FC<{ text: string }> = ({ text }) => (
    <span className="ml-2 text-xs font-semibold bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full">{text}</span>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 relative">
      {isModalOpen && <SubscriptionModal onClose={() => setIsModalOpen(false)} onSubscribe={handleSubscribe} />}
      <div className="absolute top-4 right-4 flex items-center space-x-2 z-10">
        <button onClick={() => setLocale('en')} className={`px-3 py-1 text-sm rounded-md transition-colors ${locale === 'en' ? 'bg-indigo-500 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}>EN</button>
        <button onClick={() => setLocale('pt')} className={`px-3 py-1 text-sm rounded-md transition-colors ${locale === 'pt' ? 'bg-indigo-500 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}>PT</button>
        <button onClick={logout} className="px-3 py-1 text-sm rounded-md bg-red-500 text-white hover:bg-red-600 transition-colors">{t('logoutButton')}</button>
      </div>

      <header className="text-center mb-8">
        <h1 className="text-4xl font-bold text-indigo-500">{t('appName')}</h1>
        <p className="text-md text-gray-500 dark:text-gray-400 mt-2">{t('welcomeUser', { name: currentUser?.username || 'User' })}</p>
      </header>

      <div className="max-w-md mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">{t('myJourney')}</h2>
            {isPremium && <span className="text-sm font-bold bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-3 py-1 rounded-full">{t('premiumMember')}</span>}
        </div>
        {!startDate ? (
          <div>
            <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('selectStartDate')}
            </label>
            <input
              type="date"
              id="startDate"
              onChange={handleDateChange}
              className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
        ) : (
          <div className="text-center">
            <p className="text-lg text-gray-600 dark:text-gray-300">{t('youAre')}</p>
            <p className="text-6xl font-bold text-indigo-500 my-2">{daysSober}</p>
            <p className="text-lg text-gray-600 dark:text-gray-300">{t('daysOnYourPath')}</p>
            <button onClick={() => setStartDate(null)} className="text-sm text-indigo-400 hover:underline mt-4">{t('resetStartDate')}</button>
          </div>
        )}
      </div>
      
      {!isPremium && (
        <div className="max-w-2xl mx-auto bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl shadow-lg p-6 mb-8 text-center">
            <h3 className="font-bold text-2xl mb-2">✨ {t('premiumGoPremium')}</h3>
            <p className="text-indigo-100 mb-4">{t('premiumGoPremiumDesc')}</p>
            <button onClick={() => setIsModalOpen(true)} className="bg-white text-indigo-500 font-bold py-2 px-6 rounded-full hover:bg-gray-100 transition-transform transform hover:scale-105">
                {t('premiumModalSubscribe')}
            </button>
        </div>
      )}


       <div className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                <h3 className="font-bold text-lg mb-2">{t('creativeTools')}</h3>
                 <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{t('creativeToolsDesc')}</p>
                <div className="space-y-2">
                    <button 
                        onClick={() => setActiveView('visualize')}
                        className="w-full text-left p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-indigo-500 dark:text-indigo-400 flex items-center justify-between"
                    >
                        <span>{t('visualizeFuture')}</span>
                        <PremiumBadge text={t('premiumFeature')}/>
                    </button>
                    <button 
                        onClick={() => setActiveView('edit')}
                        className="w-full text-left p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-teal-500 dark:text-teal-400 flex items-center justify-between"
                    >
                        <span>{t('editPerspective')}</span>
                        <PremiumBadge text={t('premiumFeature')}/>
                    </button>
                    <button 
                        onClick={() => setActiveView('animate')}
                        className="w-full text-left p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sky-500 dark:text-sky-400 flex items-center justify-between"
                    >
                        <span>{t('animateGoals')}</span>
                        <PremiumBadge text={t('premiumFeature')}/>
                    </button>
                </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                <h3 className="font-bold text-lg mb-2">{t('supportTools')}</h3>
                 <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{t('supportToolsDesc')}</p>
                <div className="space-y-2">
                    <button onClick={() => setActiveView('nutrition')} className="w-full text-left p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-green-500 dark:text-green-400 flex items-center justify-between">
                        <span>{t('nutritionTitle')}</span>
                         <PremiumBadge text={t('premiumFeature')}/>
                    </button>
                    <button onClick={() => setActiveView('craving')} className="w-full text-left p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-amber-500 dark:text-amber-400">
                        {t('cravingHelper')}
                    </button>
                    <button onClick={() => setActiveView('journal')} className="w-full text-left p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-lime-500 dark:text-lime-400">
                        {t('dailyJournal')}
                    </button>
                    <button onClick={() => setActiveView('library')} className="w-full text-left p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-purple-500 dark:text-purple-400">
                        {t('navLibrary')}
                    </button>
                </div>
            </div>
       </div>

    </div>
  );
};

export default DashboardView;
