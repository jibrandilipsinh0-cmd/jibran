
import { GoogleGenAI, Modality, Type, GenerateContentResponse, Chat } from "@google/genai";
import { GroundingResult, Book } from '../types';

// Fix: Removed API key check and placeholder assignment to rely solely on the pre-configured environment variable.
const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });


// Basic text generation
export const generateText = async (prompt: string, usePro: boolean = false): Promise<string> => {
    try {
        const ai = getAiClient();
        const response = await ai.models.generateContent({
            model: usePro ? 'gemini-2.5-pro' : 'gemini-2.5-flash',
            contents: prompt,
            ...(usePro && { config: { thinkingConfig: { thinkingBudget: 32768 } } })
        });
        return response.text || "";
    } catch (error) {
        console.error("Error generating text:", error);
        return "Sorry, I encountered an error while processing your request.";
    }
};

// Chat functionality
export const createChat = (): Chat => {
    const ai = getAiClient();
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'You are Serenity, a supportive and empathetic AI companion for addiction recovery. Your tone is always calm, encouraging, and non-judgmental. Provide helpful coping strategies, positive reinforcement, and a safe space for users to talk. Do not give medical advice.',
        },
    });
};

// Image Generation
export const generateImage = async (prompt: string, size: '1K' | '2K' | '4K' = '1K'): Promise<string> => {
     try {
        const ai = getAiClient();
        // Updated to use gemini-3-pro-image-preview as requested
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: {
                parts: [{ text: prompt }]
            },
            config: {
                imageConfig: {
                    aspectRatio: "1:1",
                    imageSize: size
                }
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64EncodeString: string = part.inlineData.data;
                return `data:image/png;base64,${base64EncodeString}`;
            }
        }
        throw new Error("No image data found in response.");
     } catch(error) {
        console.error("Error generating image:", error);
        if (error instanceof Error && error.message.includes("Requested entity was not found.")) {
             throw new Error("API_KEY_INVALID");
        }
        throw new Error("Failed to generate image.");
     }
};

// Image Editing
export const editImage = async (prompt: string, base64Image: string, mimeType: string): Promise<string> => {
    try {
        const ai = getAiClient();
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    { inlineData: { data: base64Image, mimeType } },
                    { text: prompt },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64ImageBytes: string = part.inlineData.data;
                return `data:image/png;base64,${base64ImageBytes}`;
            }
        }
        throw new Error("No image data found in response.");

    } catch (error) {
        console.error("Error editing image:", error);
        throw new Error("Failed to edit image.");
    }
};


// Grounding with Google Search & Maps
export const getGroundedResponse = async (prompt: string, location?: { latitude: number; longitude: number; }): Promise<{ text: string; sources: GroundingResult[] }> => {
    try {
        const ai = getAiClient();
        const tools: any[] = [];
        let toolConfig: any = {};
        
        // Use Maps if location is available, otherwise just search
        if (location) {
            tools.push({ googleMaps: {} });
            toolConfig.retrievalConfig = {
                latLng: {
                    latitude: location.latitude,
                    longitude: location.longitude,
                }
            };
        } else {
            tools.push({ googleSearch: {} });
        }

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                tools: tools,
                ...(location && { toolConfig: toolConfig })
            },
        });
        
        const text = response.text || "Here is what I found.";
        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        
        const sources: GroundingResult[] = groundingChunks.map((chunk: any) => {
            if (chunk.web) {
                return { title: chunk.web.title, uri: chunk.web.uri, type: 'web' };
            }
            if (chunk.maps) {
                return { title: chunk.maps.title, uri: chunk.maps.googleMapsUri || chunk.maps.uri, type: 'map' };
            }
            return null;
        }).filter((source: any): source is GroundingResult => source !== null);

        return { text, sources };
    } catch (error) {
        console.error("Error with grounded response:", error);
        return { text: "Sorry, I couldn't find any information right now.", sources: [] };
    }
};


// Video Generation
export const generateVideo = async (prompt: string, base64Image: string, mimeType: string, aspectRatio: '16:9' | '9:16', resolution: '720p' | '1080p' = '720p') => {
    try {
        const ai = getAiClient();
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt,
            image: {
                imageBytes: base64Image,
                mimeType,
            },
            config: {
                numberOfVideos: 1,
                resolution: resolution,
                aspectRatio: aspectRatio
            }
        });

        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 10000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) throw new Error("Video generation failed, no download link found.");
        
        const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        if (!videoResponse.ok) throw new Error("Failed to download the generated video.");

        const videoBlob = await videoResponse.blob();
        return URL.createObjectURL(videoBlob);
    } catch (error) {
        console.error('Error generating video:', error);
        if (error instanceof Error && error.message.includes("Requested entity was not found.")) {
             throw new Error("API_KEY_INVALID");
        }
        throw new Error("Failed to generate video.");
    }
};

// TTS Generation
export const generateSpeech = async (text: string): Promise<AudioBuffer> => {
     const ai = getAiClient();
     const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say with a calm and reassuring tone: ${text}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
        },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("No audio data received from API.");
    }
    
    // Decoding logic
    const decode = (base64: string) => {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    };
    
    const outputAudioContext = new (window.AudioContext)({ sampleRate: 24000 });

    const decodeAudioData = async (data: Uint8Array): Promise<AudioBuffer> => {
        const dataInt16 = new Int16Array(data.buffer);
        const frameCount = dataInt16.length;
        const buffer = outputAudioContext.createBuffer(1, frameCount, 24000);
        const channelData = buffer.getChannelData(0);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i] / 32768.0;
        }
        return buffer;
    };
    
    return decodeAudioData(decode(base64Audio));
};


// Nutrition Analysis from Image
export const analyzeFoodImage = async (base64Image: string, mimeType: string): Promise<string> => {
    try {
        const ai = getAiClient();
        const prompt = `
You are an expert nutritionist and supportive coach for individuals in addiction recovery. Analyze the food in the image provided.

Your analysis must be structured with the following markdown headings:
**Food Identification:**
Clearly and simply identify the main food items in the image.

**Nutritional Estimate:**
Provide a brief, estimated nutritional breakdown (Calories, Protein, Carbohydrates, Fats). Preface this section by stating that it is an estimate.

**Link to Recovery:**
Explain how the identified foods can positively impact recovery. Focus on aspects like mood stabilization, energy levels, brain health, or gut health. Keep this section encouraging and brief (2-3 sentences).

**Healthy Recipe Idea:**
Suggest one simple, healthy recipe that either uses the identified ingredients or is a healthier version of the meal shown. List the ingredients and provide clear, simple steps.

---
Analyze the image now. Be positive, empathetic, and supportive. Do not give strict medical advice.
`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { inlineData: { data: base64Image, mimeType } },
                    { text: prompt },
                ],
            },
        });
        
        return response.text || "I couldn't analyze the image.";
    } catch (error) {
        console.error("Error analyzing food image:", error);
        throw new Error("Failed to analyze food image.");
    }
};

// Book Search
export const searchBooks = async (query: string): Promise<Book[]> => {
    if (!query) return [];
    try {
        const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=20`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        if (!data.items) {
            return [];
        }
        
        const books: Book[] = data.items.map((item: any) => ({
            id: item.id,
            title: item.volumeInfo.title,
            authors: item.volumeInfo.authors || ['Unknown Author'],
            coverImage: item.volumeInfo.imageLinks?.thumbnail,
            description: item.volumeInfo.description || 'No description available.',
        }));
        
        return books;

    } catch (error) {
        console.error("Error searching books:", error);
        throw new Error("Failed to fetch books.");
    }
};

// Daily Game Quest Generation
export const generateDailyQuest = async (locale: string): Promise<Array<{ id: number, title: string; description: string; xp: number }>> => {
    try {
        const ai = getAiClient();
        const languageInstruction = locale === 'pt' ? 'in Portuguese (Brazil)' : 'in English';
        
        const prompt = `Generate 3 distinct, simple, positive "Daily Quests" for someone in addiction recovery. 
        The content MUST be generated ${languageInstruction}.
        They should be achievable tasks related to mindfulness, gratitude, physical health, or social connection.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            id: { type: Type.INTEGER },
                            title: { type: Type.STRING },
                            description: { type: Type.STRING },
                            xp: { type: Type.INTEGER },
                        },
                        required: ["id", "title", "description", "xp"],
                    },
                },
            }
        });
        
        if (response.text) {
             const data = JSON.parse(response.text);
             // Ensure IDs are unique for rendering if the model duplicates them (just in case)
             return data.map((q: any, i: number) => ({ ...q, id: i + 1 }));
        }
        throw new Error("Empty response");
    } catch (error: any) {
        // Suppress 403 errors
        if (error.status !== 403 && error.status !== 'PERMISSION_DENIED' && !JSON.stringify(error).includes("403")) {
             console.error("Error generating quest:", error);
        }
        
        if (locale === 'pt') {
             return [
                { id: 1, title: "Respiração Consciente", description: "Respire fundo 5 vezes e concentre-se no momento presente.", xp: 50 },
                { id: 2, title: "Diário de Gratidão", description: "Escreva 3 coisas pelas quais você é grato hoje.", xp: 50 },
                { id: 3, title: "Meta de Hidratação", description: "Beba um copo cheio de água agora mesmo.", xp: 30 }
            ];
        }
        return [
            { id: 1, title: "Mindful Breath", description: "Take 5 deep breaths and focus on the present moment.", xp: 50 },
            { id: 2, title: "Gratitude Log", description: "Write down 3 things you are grateful for today.", xp: 50 },
            { id: 3, title: "Hydration Goal", description: "Drink a full glass of water right now.", xp: 30 }
        ];
    }
};
