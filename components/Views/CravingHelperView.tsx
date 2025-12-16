
import React, { useState } from 'react';
import { getGroundedResponse } from '../../services/geminiService';
import { GroundingResult } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';
import useGeolocation from '../../hooks/useGeolocation';
import { useLocalization } from '../../hooks/useLocalization';

const CravingHelperView: React.FC = () => {
    const { t } = useLocalization();
    const [feeling, setFeeling] = useState('');
    const [response, setResponse] = useState<{ text: string; sources: GroundingResult[] } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const location = useGeolocation();

    const handleSubmit = async () => {
        if (!feeling.trim()) return;
        setIsLoading(true);
        setResponse(null);
        
        const prompt = `I am feeling a craving related to my addiction. I feel "${feeling}". Suggest 3-5 immediate, healthy, and constructive alternative activities I can do right now to distract myself and overcome this craving. If a location is provided, suggest nearby places.`;

        try {
            const result = await getGroundedResponse(prompt, location.latitude && location.longitude ? { latitude: location.latitude, longitude: location.longitude } : undefined);
            setResponse(result);
        } catch (error) {
            console.error("Error getting grounded response:", error);
            setResponse({ text: "Sorry, I couldn't find suggestions right now. Try a deep breathing exercise.", sources: [] });
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-3xl font-bold text-amber-500">{t('cravingTitle')}</h1>
                <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('cravingDescription')}</p>
            </header>

            <div className="max-w-2xl mx-auto">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <label htmlFor="feeling" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('cravingFeeling')}</label>
                    <input
                        id="feeling"
                        type="text"
                        value={feeling}
                        onChange={(e) => setFeeling(e.target.value)}
                        placeholder={t('cravingPlaceholder')}
                        className="mt-1 w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                     {location.error && <p className="text-xs text-red-400 mt-1">Could not get location: {location.error}. Suggestions will be more general.</p>}
                    <button
                        onClick={handleSubmit}
                        disabled={isLoading || !feeling.trim()}
                        className="mt-4 w-full bg-amber-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-amber-600 disabled:bg-amber-300 disabled:cursor-not-allowed transition-colors"
                    >
                        {isLoading ? t('cravingFindingHelp') : t('cravingGetSuggestions')}
                    </button>
                </div>

                {isLoading && <div className="mt-8 flex justify-center"><LoadingSpinner text={t('cravingFindingSuggestions')} /></div>}

                {response && (
                    <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                        <h2 className="text-xl font-semibold mb-4">{t('cravingIdeas')}</h2>
                        <div className="prose prose-sm dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: response.text.replace(/\n/g, '<br/>') }}></div>
                        
                        {response.sources.length > 0 && (
                            <div className="mt-6">
                                <h3 className="font-semibold text-gray-600 dark:text-gray-300">{t('cravingSources')}</h3>
                                <ul className="mt-2 space-y-2">
                                    {response.sources.map((source, index) => (
                                        <li key={index} className="flex items-start space-x-2">
                                            <span className="text-amber-500 mt-1">{source.type === 'map' ? '📍' : '🔗'}</span>
                                            <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:underline">
                                                {source.title}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CravingHelperView;
