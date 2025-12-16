import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenaiBlob } from "@google/genai";
import { useLocalization } from '../../hooks/useLocalization';
import { useSubscription } from '../../hooks/useSubscription';
import SubscriptionModal from '../common/SubscriptionModal';

// Audio utility functions
const encode = (bytes: Uint8Array) => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
};

const decode = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
};

const decodeAudioData = async (
  data: Uint8Array,
  ctx: AudioContext,
): Promise<AudioBuffer> => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length;
  const buffer = ctx.createBuffer(1, frameCount, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
};

// Define LiveSession type locally as it is not exported from the package
type LiveSession = Awaited<ReturnType<GoogleGenAI["live"]["connect"]>>;


const SOSView: React.FC = () => {
    const { t } = useLocalization();
    const { isPremium, subscribe } = useSubscription();
    const [isSessionActive, setIsSessionActive] = useState(false);
    const [statusText, setStatusText] = useState(t('sosInitialStatus'));
    const [transcription, setTranscription] = useState<{ user: string, bot: string}[]>([]);
    const [currentTurn, setCurrentTurn] = useState({ user: '', bot: '' });
    const [isModalOpen, setIsModalOpen] = useState(false);

    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const nextStartTimeRef = useRef(0);
    const sourcesRef = useRef(new Set<AudioBufferSourceNode>());
    
    useEffect(() => {
        if (!isSessionActive) {
            setStatusText(t('sosInitialStatus'));
        }
    }, [t, isSessionActive]);

    const handleSubscribe = () => {
        subscribe();
        setIsModalOpen(false);
    };
    
    const handleButtonClick = () => {
        if (isSessionActive) {
            stopSession();
        } else {
            if (isPremium) {
                startSession();
            } else {
                setIsModalOpen(true);
            }
        }
    };

    const stopSession = useCallback(() => {
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then(session => session.close());
            sessionPromiseRef.current = null;
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (sourceRef.current) {
            sourceRef.current.disconnect();
            sourceRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        if(outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            outputAudioContextRef.current.close();
            outputAudioContextRef.current = null;
        }

        setIsSessionActive(false);
        setStatusText(t('sosEnded'));
    }, [t]);

    const startSession = async () => {
        setIsSessionActive(true);
        setStatusText(t('sosConnecting'));
        setTranscription([]);
        setCurrentTurn({ user: '', bot: '' });
        
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioContextRef.current = new (window.AudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext)({ sampleRate: 24000 });
            
            const processAudio = (audioProcessingEvent: AudioProcessingEvent) => {
                const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                const l = inputData.length;
                const int16 = new Int16Array(l);
                for (let i = 0; i < l; i++) {
                    int16[i] = inputData[i] * 32768;
                }
                const pcmBlob: GenaiBlob = {
                    data: encode(new Uint8Array(int16.buffer)),
                    mimeType: 'audio/pcm;rate=16000',
                };
                if(sessionPromiseRef.current) {
                    sessionPromiseRef.current.then((session) => {
                        session.sendRealtimeInput({ media: pcmBlob });
                    });
                }
            };
            
            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setStatusText(t('sosConnected'));
                        if(!audioContextRef.current || !streamRef.current) return;
                        sourceRef.current = audioContextRef.current.createMediaStreamSource(streamRef.current);
                        scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current.onaudioprocess = processAudio;
                        sourceRef.current.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(audioContextRef.current.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.serverContent?.outputTranscription) {
                            setCurrentTurn(prev => ({...prev, bot: prev.bot + message.serverContent.outputTranscription.text}));
                        }
                        if (message.serverContent?.inputTranscription) {
                             setCurrentTurn(prev => ({...prev, user: prev.user + message.serverContent.inputTranscription.text}));
                        }
                        if(message.serverContent?.turnComplete) {
                            setTranscription(prev => [...prev, currentTurn]);
                            setCurrentTurn({ user: '', bot: '' });
                        }
                        
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio && outputAudioContextRef.current) {
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current);
                            const source = outputAudioContextRef.current.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputAudioContextRef.current.destination);
                            source.addEventListener('ended', () => { sourcesRef.current.delete(source); });
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error("SOS session error:", e);
                        setStatusText("Connection error. Please try again.");
                        stopSession();
                    },
                    onclose: (e: CloseEvent) => {
                        stopSession();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' }}},
                    systemInstruction: "You are a calm, grounding presence for someone experiencing an intense addiction craving. Guide them through the moment. Use a soothing tone. Ask them to describe what they are feeling. Guide them in a simple 3-part breathing exercise: inhale for 4 seconds, hold for 4, exhale for 6. Remind them that this feeling will pass. Keep responses brief and calming.",
                    inputAudioTranscription: {},
                    outputAudioTranscription: {}
                },
            });

        } catch (error) {
            console.error("Failed to start SOS session:", error);
            setStatusText("Could not access microphone. Please check permissions.");
            setIsSessionActive(false);
        }
    };
    
    useEffect(() => {
        return () => {
            stopSession();
        };
    }, [stopSession]);


    return (
        <div className="p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-center text-center h-full" style={{minHeight: 'calc(100vh - 8rem)'}}>
            {isModalOpen && <SubscriptionModal onClose={() => setIsModalOpen(false)} onSubscribe={handleSubscribe} />}
            <div className={isModalOpen ? 'blur-sm pointer-events-none' : ''}>
                <header className="mb-8">
                    <h1 className="text-3xl font-bold text-red-500">{t('sosTitle')}</h1>
                    <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('sosDescription')}</p>
                </header>

                <button
                    onClick={handleButtonClick}
                    className={`relative w-48 h-48 rounded-full flex items-center justify-center text-white font-bold text-2xl transition-all duration-300 shadow-lg
                    ${isSessionActive ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-green-500 hover:bg-green-600'}`}
                >
                    {isSessionActive ? t('sosEndSession') : t('sosStart')}
                    {!isPremium && !isSessionActive && <span className="absolute -top-2 -right-2 text-xs font-semibold bg-yellow-400 text-yellow-900 px-2 py-1 rounded-full">✨ {t('premiumFeature')}</span>}
                </button>
                <p className="mt-6 text-lg text-gray-600 dark:text-gray-300">{statusText}</p>
                
                <div className="mt-8 max-w-2xl w-full text-left bg-white dark:bg-gray-800 rounded-lg p-4 max-h-60 overflow-y-auto">
                    <h3 className="font-bold mb-2">{t('sosTranscription')}</h3>
                    {transcription.map((turn, index) => (
                        <div key={index} className="mb-2">
                            <p><span className="font-semibold text-indigo-400">{t('sosYou')}:</span> {turn.user}</p>
                            <p><span className="font-semibold text-teal-400">{t('sosBot')}:</span> {turn.bot}</p>
                        </div>
                    ))}
                    {currentTurn.user && <p><span className="font-semibold text-indigo-400">{t('sosYou')}:</span> {currentTurn.user}</p>}
                    {currentTurn.bot && <p><span className="font-semibold text-teal-400">{t('sosBot')}:</span> {currentTurn.bot}</p>}
                </div>
            </div>
        </div>
    );
};

export default SOSView;