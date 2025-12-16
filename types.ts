
export type View = 'dashboard' | 'chat' | 'journal' | 'sos' | 'visualize' | 'edit' | 'animate' | 'craving' | 'nutrition' | 'music' | 'exercise' | 'library' | 'game';

export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
}

export interface JournalEntry {
    id: string;
    date: string;
    content: string;
    analysis?: string;
}

export interface GroundingResult {
    title: string;
    uri: string;
    type: 'map' | 'web';
}

export interface Book {
    id: string;
    title: string;
    authors: string[];
    coverImage?: string;
    description: string;
}
