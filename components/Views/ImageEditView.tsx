
import React, { useState, useRef } from 'react';
import { editImage } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';
import { useLocalization } from '../../hooks/useLocalization';
import { useSubscription } from '../../hooks/useSubscription';
import SubscriptionModal from '../common/SubscriptionModal';
import StudioNav from '../common/StudioNav';
import { View } from '../../types';

interface ImageEditViewProps {
    setActiveView: (view: View) => void;
}

const ImageEditView: React.FC<ImageEditViewProps> = ({ setActiveView }) => {
    const { t } = useLocalization();
    const { isPremium, subscribe } = useSubscription();
    const [prompt, setPrompt] = useState('');
    const [originalImage, setOriginalImage] = useState<{ url: string; base64: string; type: string; } | null>(null);
    const [editedImageUrl, setEditedImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const presets = [
        { name: t('editPresetVintage'), prompt: 'Apply a warm, faded vintage film look to this image, with slightly desaturated colors and a soft grain.' },
        { name: t('editPresetBW'), prompt: 'Convert this image to a high-contrast, dramatic black and white with deep blacks and bright whites.' },
        { name: t('editPresetSepia'), prompt: 'Give this image a classic, warm sepia tone for an antique feel.' },
        { name: t('editPresetGlow'), prompt: 'Add a soft, dreamy, ethereal glow to the image, making it look magical.' },
        { name: t('editPresetVibrant'), prompt: 'Enhance the colors to be more vibrant and saturated, making the image pop.' },
    ];

    const handleSubscribe = () => {
        subscribe();
        setIsModalOpen(false);
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = (reader.result as string).split(',')[1];
                setOriginalImage({
                    url: URL.createObjectURL(file),
                    base64: base64String,
                    type: file.type,
                });
                setEditedImageUrl(null);
            };
            reader.readAsDataURL(file);
        }
    };

    const handlePresetClick = async (presetPrompt: string) => {
        if (!isPremium) {
            setIsModalOpen(true);
            return;
        }
        if (!originalImage) return;

        setPrompt(presetPrompt); // For user feedback in the textarea

        setIsLoading(true);
        setError(null);
        setEditedImageUrl(null);
        try {
            const url = await editImage(presetPrompt, originalImage.base64, originalImage.type);
            setEditedImageUrl(url);
        } catch (err) {
            setError(t('editError'));
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!isPremium) {
            setIsModalOpen(true);
            return;
        }
        if (!prompt.trim() || !originalImage) return;
        setIsLoading(true);
        setError(null);
        setEditedImageUrl(null);
        try {
            const url = await editImage(prompt, originalImage.base64, originalImage.type);
            setEditedImageUrl(url);
        } catch (err) {
            setError(t('editError'));
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <StudioNav activeView="edit" setActiveView={setActiveView} />
            {isModalOpen && <SubscriptionModal onClose={() => setIsModalOpen(false)} onSubscribe={handleSubscribe} />}
            <div className={isModalOpen ? 'blur-sm pointer-events-none' : ''}>
                <header className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-purple-500">{t('editTitle')}</h1>
                    <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('editDescription')}</p>
                </header>

                <div className="max-w-4xl mx-auto">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                        {!originalImage ? (
                            <div className="text-center">
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="bg-purple-500 text-white font-semibold py-3 px-6 rounded-lg hover:bg-purple-600 transition-colors"
                                >
                                    {t('editUpload')}
                                </button>
                                <input
                                    type="file"
                                    accept="image/*"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                            </div>
                        ) : (
                            <div>
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder={t('editPlaceholder')}
                                    rows={3}
                                    className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                                />
                                <button
                                    onClick={handleSubmit}
                                    disabled={isLoading || !prompt.trim()}
                                    className="mt-4 w-full bg-purple-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-purple-600 disabled:bg-purple-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                                >
                                    {isLoading ? t('editEditing') : t('editTransform')}
                                     {!isPremium && <span className="ml-2 text-xs font-semibold bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full">✨ {t('premiumFeature')}</span>}
                                </button>
                                
                                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                                    <h4 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-2">{t('editPresetsTitle')}</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {presets.map(preset => (
                                            <button
                                                key={preset.name}
                                                onClick={() => handlePresetClick(preset.prompt)}
                                                disabled={isLoading}
                                                className="px-3 py-1.5 text-sm font-medium rounded-full transition-colors bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-purple-100 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {preset.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {error && <p className="mt-4 text-center text-red-500">{error}</p>}

                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                        <div className="text-center">
                            <h3 className="text-lg font-semibold mb-2">{t('editOriginal')}</h3>
                            {originalImage ? (
                                <img src={originalImage.url} alt="Original" className="rounded-lg shadow-md mx-auto" style={{maxWidth: '100%', maxHeight: '400px'}} />
                            ) : (
                                <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400">
                                    {t('editYourImage')}
                                </div>
                            )}
                        </div>
                        <div className="text-center">
                            <h3 className="text-lg font-semibold mb-2">{t('editEdited')}</h3>
                            {isLoading ? (
                                <div className="h-64 flex items-center justify-center"><LoadingSpinner text={t('editEditing')} /></div>
                            ) : editedImageUrl ? (
                                <img src={editedImageUrl} alt="Edited" className="rounded-lg shadow-md mx-auto" style={{maxWidth: '100%', maxHeight: '400px'}}/>
                            ) : (
                                <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400">
                                    {t('editTransformedImage')}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ImageEditView;
