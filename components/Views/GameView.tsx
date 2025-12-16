
import React, { useState, useEffect } from 'react';
import { useLocalization } from '../../hooks/useLocalization';
import { generateDailyQuest } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';

interface Quest {
    id: number;
    title: string;
    description: string;
    xp: number;
    completed: boolean;
    date: string;
}

const GameView: React.FC = () => {
    const { t, locale } = useLocalization();
    const [quests, setQuests] = useState<Quest[]>([]);
    const [loading, setLoading] = useState(false);
    const [xp, setXp] = useState(0);
    const [level, setLevel] = useState(1);

    useEffect(() => {
        // Load XP
        const savedXp = parseInt(localStorage.getItem('userXP') || '0');
        setXp(savedXp);
        setLevel(Math.floor(savedXp / 500) + 1);

        const today = new Date().toDateString();
        const savedQuestsString = localStorage.getItem('dailyQuests');
        const savedQuestLocale = localStorage.getItem('dailyQuestsLocale');

        if (savedQuestsString) {
            const savedQuests: Quest[] = JSON.parse(savedQuestsString);
            const isSameDate = savedQuests.length > 0 && savedQuests[0].date === today;
            // Check if the stored quests are in the same language as the current locale
            const isSameLocale = savedQuestLocale === locale;

            if (isSameDate && isSameLocale) {
                setQuests(savedQuests);
                return;
            }
        }
        
        // Generate new quests if none exist for today or language doesn't match
        fetchNewQuests(today, locale);
    }, [locale]);

    const fetchNewQuests = async (date: string, currentLocale: string) => {
        setLoading(true);
        
        // Attempt to preserve completion status from previous quests of same day (even if language changed)
        const savedQuestsString = localStorage.getItem('dailyQuests');
        let previousQuests: Quest[] = [];
        if (savedQuestsString) {
             const parsed = JSON.parse(savedQuestsString);
             if (parsed.length > 0 && parsed[0].date === date) {
                 previousQuests = parsed;
             }
        }

        const newQuestsData = await generateDailyQuest(currentLocale);
        
        const newQuests: Quest[] = newQuestsData.map((q, index) => {
            // Map completion status by index (assuming quest order/structure is similar enough)
            const completed = previousQuests[index] ? previousQuests[index].completed : false;
            return {
                ...q,
                completed: completed,
                date: date
            };
        });
        
        setQuests(newQuests);
        localStorage.setItem('dailyQuests', JSON.stringify(newQuests));
        localStorage.setItem('dailyQuestsLocale', currentLocale);
        setLoading(false);
    };

    const completeQuest = (questId: number) => {
        const questIndex = quests.findIndex(q => q.id === questId);
        if (questIndex === -1 || quests[questIndex].completed) return;

        const updatedQuests = [...quests];
        updatedQuests[questIndex].completed = true;
        
        setQuests(updatedQuests);
        localStorage.setItem('dailyQuests', JSON.stringify(updatedQuests));

        const earnedXp = updatedQuests[questIndex].xp;
        const newXp = xp + earnedXp;
        setXp(newXp);
        setLevel(Math.floor(newXp / 500) + 1);
        localStorage.setItem('userXP', newXp.toString());
    };

    const totalQuests = quests.length;
    const completedQuests = quests.filter(q => q.completed).length;
    const progressPercentage = totalQuests > 0 ? (completedQuests / totalQuests) * 100 : 0;

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
                    {t('gameTitle')}
                </h1>
                <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('gameDescription')}</p>
            </header>

            <div className="max-w-xl mx-auto">
                {/* Stats Card */}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-2 bg-gray-200 dark:bg-gray-700">
                         <div 
                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
                            style={{ width: `${(xp % 500) / 5}%` }}
                         ></div>
                    </div>
                    <div className="mt-2 flex justify-around items-center">
                        <div>
                            <span className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{t('gameLevel')}</span>
                            <div className="text-5xl font-black text-indigo-500">{level}</div>
                        </div>
                        <div className="h-12 w-px bg-gray-200 dark:bg-gray-700"></div>
                        <div>
                             <span className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Total XP</span>
                             <div className="text-3xl font-bold text-gray-700 dark:text-gray-200">{xp}</div>
                        </div>
                    </div>
                </div>

                {/* Progress Bar for Today */}
                <div className="mb-6">
                    <div className="flex justify-between text-sm mb-1 text-gray-600 dark:text-gray-400">
                        <span>{t('gameDailyQuest')} Progress</span>
                        <span>{completedQuests}/{totalQuests} Completed</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                        <div 
                            className="bg-green-500 h-3 rounded-full transition-all duration-500" 
                            style={{ width: `${progressPercentage}%` }}
                        ></div>
                    </div>
                </div>

                {/* Quests List */}
                <div className="space-y-4">
                    {loading ? (
                        <div className="py-12 bg-white dark:bg-gray-800 rounded-xl shadow-lg"><LoadingSpinner text={t('gameGenerating')} /></div>
                    ) : (
                        quests.map((quest) => (
                            <div key={quest.id} className={`bg-white dark:bg-gray-800 rounded-xl shadow-md p-4 transition-all duration-300 border-l-4 ${quest.completed ? 'border-green-500 opacity-80' : 'border-purple-500'}`}>
                                <div className="flex justify-between items-start mb-2">
                                    <span className="bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-xs font-bold px-2 py-1 rounded">
                                        Quest #{quest.id}
                                    </span>
                                    <span className="text-yellow-500 font-bold flex items-center text-sm">
                                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                                        +{quest.xp} XP
                                    </span>
                                </div>
                                <h3 className={`text-lg font-bold mb-1 ${quest.completed ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-800 dark:text-white'}`}>{quest.title}</h3>
                                <p className={`text-sm mb-4 ${quest.completed ? 'text-gray-400 dark:text-gray-500' : 'text-gray-600 dark:text-gray-300'}`}>{quest.description}</p>
                                
                                {quest.completed ? (
                                    <div className="w-full bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 py-2 rounded-lg text-center font-bold text-sm flex items-center justify-center">
                                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                        {t('gameCompleted')}
                                    </div>
                                ) : (
                                    <button 
                                        onClick={() => completeQuest(quest.id)}
                                        className="w-full py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg shadow-sm text-sm transition-colors"
                                    >
                                        {t('gameCompleteButton')}
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default GameView;
