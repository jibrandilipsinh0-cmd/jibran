import React, { useState, useRef, useEffect } from 'react';
import { Book } from '../../types';
import { useLocalization } from '../../hooks/useLocalization';
import { searchBooks, generateSpeech } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';

const LibraryView: React.FC = () => {
    const { t } = useLocalization();
    const [searchQuery, setSearchQuery] = useState('');
    const [books, setBooks] = useState<Book[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    const [selectedBook, setSelectedBook] = useState<Book | null>(null);
    const [audioState, setAudioState] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle');
    
    const audioContextRef = useRef<AudioContext | null>(null);
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

    useEffect(() => {
        // Cleanup audio resources when the modal is closed or component unmounts
        return () => {
            stopAudio();
        };
    }, [selectedBook]);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        
        setIsSearching(true);
        setHasSearched(true);
        setBooks([]);
        try {
            const results = await searchBooks(searchQuery);
            setBooks(results);
        } catch (error) {
            console.error("Failed to search books:", error);
            setBooks([]);
        } finally {
            setIsSearching(false);
        }
    };


    const openReader = (book: Book) => {
        setSelectedBook(book);
    };

    const closeReader = () => {
        setSelectedBook(null);
        stopAudio();
    };

    const stopAudio = () => {
        if (audioSourceRef.current) {
            audioSourceRef.current.stop();
            audioSourceRef.current.disconnect();
            audioSourceRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        setAudioState('idle');
    };

    const handleListen = async () => {
        if (!selectedBook) return;

        if (audioState === 'playing') {
            audioContextRef.current?.suspend();
            setAudioState('paused');
            return;
        }
        if (audioState === 'paused') {
            audioContextRef.current?.resume();
            setAudioState('playing');
            return;
        }

        stopAudio();
        setAudioState('loading');
        
        try {
            // Use an excerpt for demonstration to avoid long API calls
            const excerpt = selectedBook.description.substring(0, 500);
            const audioBuffer = await generateSpeech(excerpt);

            audioContextRef.current = new (window.AudioContext)({ sampleRate: 24000 });
            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContextRef.current.destination);
            source.start();
            
            source.onended = () => {
                setAudioState('idle');
                audioContextRef.current = null;
                audioSourceRef.current = null;
            };

            audioSourceRef.current = source;
            setAudioState('playing');

        } catch (error) {
            console.error("Error generating speech:", error);
            setAudioState('error');
        }
    };


    const ReaderModal: React.FC = () => {
        if (!selectedBook) return null;
        return (
             <div className="fixed inset-0 bg-black bg-opacity-75 z-40 flex items-center justify-center p-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl h-full max-h-[90vh] flex flex-col">
                    <header className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                        <div>
                            <h3 className="text-xl font-bold">{selectedBook.title}</h3>
                            <p className="text-sm text-gray-500">{selectedBook.authors.join(', ')}</p>
                        </div>
                        <button onClick={closeReader} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">&times;</button>
                    </header>
                    <main className="p-6 overflow-y-auto flex-grow">
                        <p className="whitespace-pre-wrap leading-relaxed">{selectedBook.description}</p>
                    </main>
                    <footer className="p-4 border-t dark:border-gray-700">
                        <button
                            onClick={handleListen}
                            disabled={audioState === 'loading' || !selectedBook.description || selectedBook.description === 'No description available.'}
                            className="w-full bg-indigo-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-600 disabled:bg-indigo-300 flex items-center justify-center"
                        >
                            {audioState === 'loading' && <LoadingSpinner text={t('libraryGeneratingAudio')} />}
                            {audioState === 'idle' && <span>{t('libraryListen')}</span>}
                            {audioState === 'playing' && <span>{t('libraryPause')}</span>}
                            {audioState === 'paused' && <span>{t('libraryResume')}</span>}
                             {audioState === 'error' && <span>{t('libraryAudioError')}</span>}
                        </button>
                    </footer>
                </div>
            </div>
        )
    }

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-3xl font-bold text-purple-500">{t('libraryTitle')}</h1>
                <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('libraryDescription')}</p>
            </header>

            <div className="max-w-4xl mx-auto">
                <form onSubmit={handleSearch} className="relative mb-8">
                    <input
                        type="text"
                        placeholder={t('librarySearchPlaceholder')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-4 pr-12 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <button type="submit" className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-500 hover:text-purple-500">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" /></svg>
                    </button>
                </form>
                
                {isSearching ? (
                     <div className="flex justify-center mt-8">
                        <LoadingSpinner text={t('librarySearching')} />
                    </div>
                ) : books.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {books.map(book => (
                            <button key={book.id} onClick={() => openReader(book)} className="text-left group">
                                <div className="aspect-[2/3] bg-gray-200 dark:bg-gray-700 rounded-lg shadow-md group-hover:shadow-xl transition-shadow flex flex-col justify-end overflow-hidden">
                                    {book.coverImage ? (
                                        <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="p-2">
                                            <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm leading-tight">{book.title}</h3>
                                            <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{book.authors.join(', ')}</p>
                                        </div>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                ) : hasSearched ? (
                     <p className="text-center text-gray-500 mt-8">{t('libraryNoResults')}</p>
                ) : (
                    <p className="text-center text-gray-500 mt-8">{t('libraryInitialPrompt')}</p>
                )}
            </div>
            
            {selectedBook && <ReaderModal />}
        </div>
    );
};

export default LibraryView;