
import React, { useState } from 'react';
import { JournalEntry } from '../../types';
import { generateText } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';
import { useLocalization } from '../../hooks/useLocalization';
import { useSubscription } from '../../hooks/useSubscription';
import SubscriptionModal from '../common/SubscriptionModal';

// Helper component to render simple markdown
const SimpleMarkdown: React.FC<{ text: string }> = ({ text }) => {
    if (!text) return null;
    const html = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
        .replace(/\n/g, '<br />');
    return <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-indigo-700 dark:text-indigo-200 mt-1" dangerouslySetInnerHTML={{ __html: html }} />;
};


const JournalView: React.FC = () => {
    const { t } = useLocalization();
    const { isPremium, subscribe } = useSubscription();
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [currentContent, setCurrentContent] = useState('');
    const [analyzingEntryId, setAnalyzingEntryId] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const handleSubscribe = () => {
        subscribe();
        setIsModalOpen(false);
    };

    const handleSaveEntry = () => {
        if (currentContent.trim() === '') return;
        const newEntry: JournalEntry = {
            id: new Date().toISOString(),
            date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
            content: currentContent,
        };
        setEntries([newEntry, ...entries]);
        setCurrentContent('');
    };
    
    const handleAnalysisClick = (entry: JournalEntry) => {
        if (isPremium) {
            analyzeEntry(entry);
        } else {
            setIsModalOpen(true);
        }
    };

    const analyzeEntry = async (entry: JournalEntry) => {
        if (!entry) return;
        setAnalyzingEntryId(entry.id);
        const prompt = `
You are an AI assistant specialized in addiction recovery support. Your role is to analyze a journal entry with empathy and provide structured, helpful feedback. Do not provide medical advice.

Analyze the following journal entry:
---
"${entry.content}"
---

Based on the entry, provide the following analysis in a structured format. Use Markdown for formatting (bold headings).

**Key Themes:**
Identify 1-3 recurring ideas or central topics in this entry.

**Emotional Landscape:**
Describe the primary emotions expressed (e.g., frustration, hope, sadness). Note any shifts in emotion.

**Potential Triggers:**
Gently identify any specific situations, feelings, people, or thoughts mentioned that could be potential triggers for addictive behavior.

**Actionable Insight & Reflection:**
Offer one gentle, actionable suggestion or a question for reflection based on your analysis. This should empower the user to think more deeply or try a constructive coping strategy. For example, if they mention stress, you could suggest a specific relaxation technique.

Keep the entire analysis concise, supportive, and non-judgmental.`;

        try {
            // Use the 'pro' model for more nuanced analysis
            const analysis = await generateText(prompt, true);
            setEntries(entries.map(e => e.id === entry.id ? { ...e, analysis } : e));
        } catch (error) {
            console.error("Error analyzing entry:", error);
            setEntries(entries.map(e => e.id === entry.id ? { ...e, analysis: "Sorry, I couldn't analyze this entry right now." } : e));
        } finally {
            setAnalyzingEntryId(null);
        }
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            {isModalOpen && <SubscriptionModal onClose={() => setIsModalOpen(false)} onSubscribe={handleSubscribe} />}
            <div className={isModalOpen ? 'blur-sm' : ''}>
                <header className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-indigo-500">{t('journalTitle')}</h1>
                    <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('journalDescription')}</p>
                </header>

                <div className="max-w-2xl mx-auto mb-8">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                        <textarea
                            value={currentContent}
                            onChange={(e) => setCurrentContent(e.target.value)}
                            placeholder={t('journalPlaceholder')}
                            rows={6}
                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <button
                            onClick={handleSaveEntry}
                            disabled={!currentContent.trim()}
                            className="mt-4 w-full bg-indigo-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-600 disabled:bg-indigo-300 disabled:cursor-not-allowed transition-colors"
                        >
                            {t('journalSave')}
                        </button>
                    </div>
                </div>

                <div className="max-w-2xl mx-auto space-y-6">
                    <h2 className="text-2xl font-semibold text-center">{t('journalPastEntries')}</h2>
                    {entries.length === 0 ? (
                        <p className="text-center text-gray-500 dark:text-gray-400">{t('journalEmpty')}</p>
                    ) : (
                        entries.map(entry => (
                            <div key={entry.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                                <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-2">{entry.date}</p>
                                <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{entry.content}</p>
                                
                                {analyzingEntryId === entry.id ? (
                                    <div className="mt-4"><LoadingSpinner text={t('journalAnalyzing')} /></div>
                                ) : entry.analysis ? (
                                    <div className="mt-4 p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg border-l-4 border-indigo-400">
                                        <h4 className="font-bold text-indigo-800 dark:text-indigo-300">{t('journalAnalysis')}</h4>
                                        <SimpleMarkdown text={entry.analysis} />
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => handleAnalysisClick(entry)}
                                        className="mt-4 text-sm font-semibold text-indigo-500 hover:text-indigo-600 transition-colors flex items-center"
                                    >
                                        {t('journalAnalyze')}
                                        {!isPremium && <span className="ml-2 text-xs font-semibold bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full">{t('premiumFeature')}</span>}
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

export default JournalView;
