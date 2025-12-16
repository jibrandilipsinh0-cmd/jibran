
import React, { useState, useRef, useEffect } from 'react';
import { generateVideo } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';
import ApiKeyModal from '../common/ApiKeyModal';
import { useLocalization } from '../../hooks/useLocalization';
import { useSubscription } from '../../hooks/useSubscription';
import SubscriptionModal from '../common/SubscriptionModal';
import StudioNav from '../common/StudioNav';
import { View } from '../../types';

interface AnimateViewProps {
    setActiveView: (view: View) => void;
}

const AnimateView: React.FC<AnimateViewProps> = ({ setActiveView }) => {
    const { t } = useLocalization();
    const { isPremium, subscribe } = useSubscription();
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
    const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
    const [format, setFormat] = useState<'mp4' | 'gif'>('mp4');
    
    const [image, setImage] = useState<{ url: string; base64: string; type: string; } | null>(null);
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
    const [isSubModalOpen, setIsSubModalOpen] = useState(false);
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
            if (prompt.trim() && image && isPremium) {
                initiateVideoGeneration();
            }
        }
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = (reader.result as string).split(',')[1];
                setImage({ url: URL.createObjectURL(file), base64: base64String, type: file.type });
                setVideoUrl(null);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const loadingMessages = [
        "Warming up the digital animator...",
        "Composing pixels into motion...",
        "This can take a few minutes, thanks for your patience!",
        "Rendering your vision into a video...",
        "Almost there, adding the final touches..."
    ];

    const handleSubmit = async () => {
        if (!isPremium) {
            setIsSubModalOpen(true);
            return;
        }
        if (!hasSelectedKey) {
            setIsKeyModalOpen(true);
            return;
        }
        initiateVideoGeneration();
    };

    const initiateVideoGeneration = async () => {
        if (!prompt.trim() || !image) return;
        setIsLoading(true);
        setError(null);
        setVideoUrl(null);
        
        let messageIndex = 0;
        setLoadingMessage(loadingMessages[messageIndex]);
        const interval = setInterval(() => {
            messageIndex = (messageIndex + 1) % loadingMessages.length;
            setLoadingMessage(loadingMessages[messageIndex]);
        }, 5000);

        try {
            const url = await generateVideo(prompt, image.base64, image.type, aspectRatio, resolution);
            setVideoUrl(url);
        } catch (err) {
            if (err instanceof Error && err.message === "API_KEY_INVALID") {
                setError("Your API key is invalid. Please select a valid key.");
                setHasSelectedKey(false);
            } else {
                setError(t('animateError'));
            }
            console.error(err);
        } finally {
            setIsLoading(false);
            clearInterval(interval);
        }
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <StudioNav activeView="animate" setActiveView={setActiveView} />
            {isKeyModalOpen && <ApiKeyModal onSelectKey={handleSelectKey} onClose={() => setIsKeyModalOpen(false)} />}
            {isSubModalOpen && <SubscriptionModal onClose={() => setIsSubModalOpen(false)} onSubscribe={handleSubscribe} />}

            <div className={isKeyModalOpen || isSubModalOpen ? 'blur-sm pointer-events-none' : ''}>
                <header className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-sky-500">{t('animateTitle')}</h1>
                    <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('animateDescription')}</p>
                </header>

                <div className="max-w-2xl mx-auto">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 space-y-4">
                        {!image ? (
                            <div className="text-center">
                                <button onClick={() => fileInputRef.current?.click()} className="bg-sky-500 text-white font-semibold py-3 px-6 rounded-lg hover:bg-sky-600 transition-colors">
                                    {t('editUpload')}
                                </button>
                            </div>
                        ) : (
                            <div className="flex justify-center">
                                <img src={image.url} alt="Uploaded for animation" className="rounded-lg max-h-48" />
                            </div>
                        )}
                        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />

                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder={t('animatePlaceholder')}
                            rows={3}
                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{t('visualizeAspectRatio')}</label>
                                <div className="flex gap-2">
                                    <button onClick={() => setAspectRatio('16:9')} className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${aspectRatio === '16:9' ? 'bg-sky-500 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-sky-100'}`}>16:9 (Landscape)</button>
                                    <button onClick={() => setAspectRatio('9:16')} className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${aspectRatio === '9:16' ? 'bg-sky-500 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-sky-100'}`}>9:16 (Portrait)</button>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{t('animateQuality')}</label>
                                    <select
                                        value={resolution}
                                        onChange={(e) => setResolution(e.target.value as '720p' | '1080p')}
                                        className="w-full p-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    >
                                        <option value="720p">{t('qualityStandard')}</option>
                                        <option value="1080p">{t('qualityHigh')}</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{t('animateFormat')}</label>
                                    <select
                                        value={format}
                                        onChange={(e) => setFormat(e.target.value as 'mp4' | 'gif')}
                                        className="w-full p-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    >
                                        <option value="mp4">{t('formatMP4')}</option>
                                        <option value="gif">{t('formatGIF')}</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={isLoading || !prompt.trim() || !image}
                            className="w-full bg-sky-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-sky-600 disabled:bg-sky-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                        >
                            {isLoading ? t('animateAnimating') : t('animateGenerate')}
                             {!isPremium && <span className="ml-2 text-xs font-semibold bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full">✨ {t('premiumFeature')}</span>}
                        </button>
                    </div>

                    {isLoading && <div className="mt-8 flex justify-center"><LoadingSpinner text={loadingMessage} /></div>}
                    {error && <p className="mt-4 text-center text-red-500">{error}</p>}
                    
                    {videoUrl && (
                        <div className="mt-8 bg-black rounded-xl shadow-lg p-2">
                             {/* Note: The API always returns MP4. Since we cannot perform client-side MP4 to GIF conversion without heavy libraries, we display the MP4. 
                                 Future updates could add a converter service. */}
                            <video src={videoUrl} controls autoPlay loop className="rounded-lg w-full h-auto" />
                            {format === 'gif' && (
                                <p className="text-xs text-center text-gray-400 mt-2">* GIF conversion is currently unavailable. Displaying MP4.</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AnimateView;
