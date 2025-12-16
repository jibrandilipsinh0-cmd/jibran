
import React, { useState, useMemo } from 'react';
import { useLocalization } from '../../hooks/useLocalization';

interface Track {
  id: number;
  title: string;
  artist: string;
  url: string;
}

const MusicView: React.FC = () => {
    const { t } = useLocalization();
    const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const tracks = useMemo<Track[]>(() => [
        { id: 1, title: t('musicTrack1Title'), artist: t('musicTrack1Artist'), url: 'https://cdn.pixabay.com/download/audio/2022/02/01/audio_eb72193de3.mp3' },
        { id: 2, title: t('musicTrack2Title'), artist: t('musicTrack2Artist'), url: 'https://cdn.pixabay.com/download/audio/2022/11/22/audio_2422e1c3b6.mp3' },
        { id: 3, title: t('musicTrack3Title'), artist: t('musicTrack3Artist'), url: 'https://cdn.pixabay.com/download/audio/2022/09/20/audio_55a8276f53.mp3' },
        { id: 4, title: t('musicTrack4Title'), artist: t('musicTrack4Artist'), url: 'https://cdn.pixabay.com/download/audio/2022/08/11/audio_a1249b629b.mp3' },
        { id: 5, title: t('musicTrack5Title'), artist: t('musicTrack5Artist'), url: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_82833612f1.mp3' },
        { id: 6, title: t('musicTrack6Title'), artist: t('musicTrack6Artist'), url: 'https://cdn.pixabay.com/download/audio/2023/11/20/audio_f5231c5192.mp3' },
    ], [t]);

    const handlePlayTrack = (track: Track) => {
        setCurrentTrack(track);
    };

    const filteredTracks = useMemo(() => {
        return tracks.filter(track =>
            track.title.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [tracks, searchQuery]);
    
    const recommendedTracks = useMemo(() => tracks.slice(0, 3), [tracks]);

    const TrackButton: React.FC<{track: Track}> = ({ track }) => (
         <button
            onClick={() => handlePlayTrack(track)}
            className={`w-full text-left p-4 rounded-lg transition-all duration-200 flex items-center justify-between shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                currentTrack?.id === track.id
                    ? 'bg-blue-500 text-white transform scale-105'
                    : 'bg-white dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-gray-700'
            }`}
        >
            <div>
                <h3 className="font-semibold text-lg">{track.title}</h3>
                <p className={`text-sm ${currentTrack?.id === track.id ? 'text-blue-200' : 'text-gray-500 dark:text-gray-400'}`}>{track.artist}</p>
            </div>
            <div className="text-2xl">
                {currentTrack?.id === track.id ? '🎶' : '▶️'}
            </div>
        </button>
    );

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-3xl font-bold text-blue-500">{t('musicTitle')}</h1>
                <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('musicDescription')}</p>
            </header>

            <div className="max-w-2xl mx-auto space-y-8">
                <div className="relative">
                    <input
                        type="text"
                        placeholder={t('musicSearchPlaceholder')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                
                {searchQuery.length === 0 && (
                    <section>
                        <h2 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-300">{t('musicRecommendationsTitle')}</h2>
                        <div className="space-y-4">
                            {recommendedTracks.map(track => <TrackButton key={track.id} track={track} />)}
                        </div>
                    </section>
                )}

                <section>
                    <h2 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-300">
                         {searchQuery.length > 0 ? `Results for "${searchQuery}"` : t('musicAllTracksTitle')}
                    </h2>
                     <div className="space-y-4">
                        {filteredTracks.map(track => <TrackButton key={track.id} track={track} />)}
                        {filteredTracks.length === 0 && <p className="text-center text-gray-500 dark:text-gray-400">No tracks found.</p>}
                     </div>
                </section>
            </div>

            {currentTrack && (
                <div className="sticky bottom-20 left-0 right-0 p-4 mt-8">
                    <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-xl p-4">
                        <p className="font-semibold text-center mb-2">{currentTrack.title}</p>
                        <audio
                            key={currentTrack.id}
                            src={currentTrack.url}
                            controls
                            autoPlay
                            className="w-full"
                        >
                            Your browser does not support the audio element.
                        </audio>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MusicView;
