export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
        reviewSnippets?: {
            reviewText?: string;
        }[]
    }
  };
}

export interface ParsedEvent {
  title: string;
  date: string;
  isoDate?: string;
  location: string;
  description: string;
  link: string;
}

export interface ParsedVenue {
  name: string;
  rating: string;
  type: string;
  location: string;
  description: string;
  images?: string[];
}

export interface VenueFilters {
  minRating: string;
  priceLevel: string;
  amenities: string[];
}

export interface SearchState {
  isLoading: boolean;
  query: string;
  rawResponse: string;
  parsedEvents: ParsedEvent[];
  parsedVenues: ParsedVenue[];
  groundingChunks: GroundingChunk[];
  error: string | null;
  mode: 'events' | 'venues';
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  organization: string;
}