import React, { useState, useRef } from 'react';
import { analyzeFoodImage } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';
import { useLocalization } from '../../hooks/useLocalization';
import { useSubscription } from '../../hooks/useSubscription';
import SubscriptionModal from '../common/SubscriptionModal';

// Helper to render markdown from the service
const SimpleMarkdown: React.FC<{ text: string }> = ({ text }) => {
    if (!text) return null;
    const html = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br />');
    return <div className="prose prose-sm dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: html }} />;
};


const NutritionView: React.FC = () => {
    const { t } = useLocalization();
    const { isPremium, subscribe } = useSubscription();
    
    const [image, setImage] = useState<{ url: string; base64: string; type: string; } | null>(null);
    const [analysisResult, setAnalysisResult] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const handleSubscribe = () => {
        subscribe();
        setIsModalOpen(false);
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = (reader.result as string).split(',')[1];
                setImage({
                    url: URL.createObjectURL(file),
                    base64: base64String,
                    type: file.type,
                });
                setAnalysisResult(null);
                setError(null);
            };
            reader.readAsDataURL(file);
        } else {
            setError("Please upload a valid image file.");
        }
    };
    
    const handleSubmit = async () => {
        if (!isPremium) {
            setIsModalOpen(true);
            return;
        }
        if (!image) return;
        
        setIsLoading(true);
        setError(null);
        setAnalysisResult(null);
        
        try {
            const result = await analyzeFoodImage(image.base64, image.type);
            setAnalysisResult(result);
        } catch (err) {
            setError(t('nutritionError'));
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="p-4 sm:p-6 lg:p-8">
            {isModalOpen && <SubscriptionModal onClose={() => setIsModalOpen(false)} onSubscribe={handleSubscribe} />}
            <div className={isModalOpen ? 'blur-sm pointer-events-none' : ''}>
                <header className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-green-500">{t('nutritionTitle')}</h1>
                    <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('nutritionDescription')}</p>
                </header>

                <div className="max-w-2xl mx-auto">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                        {image ? (
                             <div className="flex flex-col items-center">
                                <img src={image.url} alt="Meal" className="rounded-lg max-h-64 shadow-md" />
                                <button
                                    onClick={() => {
                                        setImage(null);
                                        setAnalysisResult(null);
                                        if (fileInputRef.current) fileInputRef.current.value = "";
                                    }}
                                    className="mt-4 text-sm text-gray-500 hover:text-red-500"
                                >
                                    Remove Image
                                </button>
                            </div>
                        ) : (
                            <div 
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full h-48 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{t('nutritionUpload')}</p>
                            </div>
                        )}
                        <input
                            type="file"
                            accept="image/*"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                        />
                         <button
                            onClick={handleSubmit}
                            disabled={isLoading || !image}
                            className="mt-6 w-full bg-green-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-green-600 disabled:bg-green-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                        >
                            {isLoading ? t('nutritionAnalyzing') : t('nutritionAnalyze')}
                            {!isPremium && <span className="ml-2 text-xs font-semibold bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full">✨ {t('premiumFeature')}</span>}
                        </button>
                    </div>

                    {isLoading && <div className="mt-8 flex justify-center"><LoadingSpinner text={t('nutritionAnalyzing')} /></div>}
                    {error && <p className="mt-4 text-center text-red-500">{error}</p>}
                    
                    {analysisResult && (
                        <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 space-y-4">
                           <SimpleMarkdown text={analysisResult} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default NutritionView;