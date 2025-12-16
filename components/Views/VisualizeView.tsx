
import React, { useState, useEffect } from 'react';
import { generateImage } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';
import { useLocalization } from '../../hooks/useLocalization';
import { useSubscription } from '../../hooks/useSubscription';
import SubscriptionModal from '../common/SubscriptionModal';
import ApiKeyModal from '../common/ApiKeyModal';
import StudioNav from '../common/StudioNav';
import { View } from '../../types';

interface VisualizeViewProps {
    setActiveView: (view: View) => void;
}

const VisualizeView: React.FC<VisualizeViewProps> = ({ setActiveView }) => {
    const { t } = useLocalization();
    const { isPremium, subscribe } = useSubscription();
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState('1:1');
    const [imageSize, setImageSize] = useState<'1K' | '2K' | '4K'>('1K');
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    const [isSubModalOpen, setIsSubModalOpen] = useState(false);
    const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
    const [hasSelectedKey, setHasSelectedKey] = useState(false);

    useEffect(() => {
        const checkApiKey = async () => {
            if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
                setHasSelectedKey(true);
            }
        };
        checkApiKey();
    }, []);

    const handleSubscribe = () => {
        subscribe();
        setIsSubModalOpen(false);
    };

    const handleSelectKey = async () => {
        if (window.aistudio) {
            await window.aistudio.openSelectKey();
            setHasSelectedKey(true); // Assume success to avoid race conditions
            setIsKeyModalOpen(false);
            if (prompt.trim() && isPremium) {
                initiateImageGeneration();
            }
        }
    };

    const handleSubmit = async () => {
        if (!isPremium) {
            setIsSubModalOpen(true);
            return;
        }
        if (!hasSelectedKey) {
            setIsKeyModalOpen(true);
            return;
        }
        initiateImageGeneration();
    };

    const initiateImageGeneration = async () => {
        if (!prompt.trim()) return;
        setIsLoading(true);
        setError(null);
        setImageUrl(null);
        try {
            const url = await generateImage(prompt, imageSize);
            setImageUrl(url);
        } catch (err) {
             if (err instanceof Error && err.message === "API_KEY_INVALID") {
                setError("Your API key is invalid. Please select a valid key.");
                setHasSelectedKey(false);
            } else {
                setError(t('visualizeError'));
            }
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const aspectRatios = ['1:1', '16:9', '9:16', '4:3', '3:4'];
    const imageSizes = ['1K', '2K', '4K'];

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <StudioNav activeView="visualize" setActiveView={setActiveView} />
            {isKeyModalOpen && <ApiKeyModal onSelectKey={handleSelectKey} onClose={() => setIsKeyModalOpen(false)} />}
            {isSubModalOpen && <SubscriptionModal onClose={() => setIsSubModalOpen(false)} onSubscribe={handleSubscribe} />}
            
            <div className={isSubModalOpen || isKeyModalOpen ? 'blur-sm pointer-events-none' : ''}>
                <header className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-teal-500">{t('visualizeTitle')}</h1>
                    <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('visualizeDescription')}</p>
                </header>

                <div className="max-w-2xl mx-auto">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder={t('visualizePlaceholder')}
                            rows={4}
                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:gap-8">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{t('visualizeAspectRatio')}</label>
                                <div className="flex flex-wrap gap-2">
                                    {aspectRatios.map(ar => (
                                        <button
                                            key={ar}
                                            onClick={() => setAspectRatio(ar)}
                                            className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${aspectRatio === ar ? 'bg-teal-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-teal-100'}`}
                                        >
                                            {ar}
                                        </button>
                                    ))}
                                </div>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{t('visualizeImageSize')}</label>
                                <div className="flex flex-wrap gap-2">
                                    {imageSizes.map(sz => (
                                        <button
                                            key={sz}
                                            onClick={() => setImageSize(sz as any)}
                                            className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${imageSize === sz ? 'bg-teal-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-teal-100'}`}
                                        >
                                            {sz}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={handleSubmit}
                            disabled={isLoading || !prompt.trim()}
                            className="mt-6 w-full bg-teal-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-teal-600 disabled:bg-teal-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                        >
                            {isLoading ? t('visualizeCreating') : t('visualizeGenerate')}
                            {!isPremium && <span className="ml-2 text-xs font-semibold bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full">✨ {t('premiumFeature')}</span>}
                        </button>
                    </div>

                    {isLoading && <div className="mt-8 flex justify-center"><LoadingSpinner text={t('visualizeGeneratingVision')} /></div>}
                    {error && <p className="mt-4 text-center text-red-500">{error}</p>}
                    
                    {imageUrl && (
                        <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-4">
                            <img src={imageUrl} alt="Generated visualization" className="rounded-lg w-full h-auto" />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VisualizeView;
