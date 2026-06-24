import { GoogleGenAI, Tool } from "@google/genai";
import { GroundingChunk, VenueFilters } from "../types";

// Ensure API key is present
const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error("API_KEY is missing from environment variables.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || 'DUMMY_KEY' });

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Helper to retry API calls on transient errors.
 */
async function generateWithRetry(modelId: string, params: any, retries = 3) {
  let lastError;
  for (let i = 0; i < retries; i++) {
    try {
      const response = await ai.models.generateContent({
        model: modelId,
        ...params
      });
      return response;
    } catch (error: any) {
      lastError = error;
      // Log warning but continue if retries left
      console.warn(`Attempt ${i + 1} failed for ${modelId}.`, error);
      
      // If it's a 4xx error (client side), usually don't retry unless it's 429 (Too Many Requests)
      if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) {
        throw error;
      }
      
      if (i < retries - 1) {
        await delay(1000 * Math.pow(2, i)); // Exponential backoff: 1s, 2s, 4s
      }
    }
  }
  throw lastError;
}

/**
 * Search for events using Google Search Grounding.
 * Uses gemini-3-flash-preview.
 */
export const searchEvents = async (query: string) => {
  const modelId = "gemini-3-flash-preview";
  
  // Specific prompt to encourage parsing-friendly output while maintaining natural language flow for the model
  const prompt = `
    Find upcoming ${query} in Bangalore (Bengaluru).
    
    I need a list of specific upcoming events with their registration details.
    
    IMPORTANT: Please format EACH event strictly using the following separator pattern so I can display them as cards. 
    Use "---EVENT---" to separate events.
    
    ---EVENT---
    Title: [Event Name]
    Date: [Date and Time - Friendly Display Format]
    ISODate: [Start Date-Time in ISO 8601 format, e.g. 2024-10-27T10:00:00. If time is unknown, use 09:00:00]
    Location: [Venue Name]
    Description: [Brief description 1-2 sentences]
    Link: [Registration URL or Official Website URL]
    
    If you find multiple events, list them all using this format.
    Ensure the links are real and extracted from the search results.
    If exact registration links aren't found, use the main event page link.
  `;

  try {
    const response = await generateWithRetry(modelId, {
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        tools: [{ googleSearch: {} } as Tool], 
      },
    });

    const text = response.text || "No results found.";
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] || [];

    return { text, chunks };
  } catch (error) {
    console.error("Error searching events:", error);
    throw error;
  }
};

/**
 * Search for venues/buildings using Google Maps Grounding.
 * Uses gemini-2.5-flash.
 */
export const searchVenues = async (query: string, userLocation?: { lat: number; lng: number }, filters?: VenueFilters) => {
  const modelId = "gemini-2.5-flash";

  let filterText = "";
  if (filters) {
    const conditions = [];
    if (filters.minRating && filters.minRating !== 'Any') conditions.push(`Minimum Rating: ${filters.minRating}`);
    if (filters.priceLevel && filters.priceLevel !== 'Any') conditions.push(`Price Level: ${filters.priceLevel}`);
    if (filters.amenities && filters.amenities.length > 0) conditions.push(`Amenities required: ${filters.amenities.join(', ')}`);
    
    if (conditions.length > 0) {
      filterText = `\n\nApply the following filters strictly if possible:\n${conditions.join('\n')}`;
    }
  }

  const prompt = `
    Find specific places, buildings, or venues related to "${query}" in Bangalore (Bengaluru).${filterText}
    
    IMPORTANT: Please format EACH venue strictly using the following separator pattern so I can display them as cards.
    Use "---VENUE---" to separate venues.

    ---VENUE---
    Name: [Venue Name]
    Rating: [Rating e.g. 4.5, or "N/A"]
    Type: [Type e.g. Convention Center, Tech Park, Hotel, etc.]
    Location: [Address or Area]
    Description: [Brief summary of features/capacity]
    Images: [Comma separated list of valid image URLs found for this venue. If none, leave empty]

    If you find multiple venues, list them all using this format.
    Provide a helpful summary in the description.
  `;

  // Use both maps and search to maximize chances of finding details and images
  const tools: Tool[] = [{ googleMaps: {} }, { googleSearch: {} }];
  
  // Add location context if available
  const toolConfig = userLocation ? {
    retrievalConfig: {
      latLng: {
        latitude: userLocation.lat,
        longitude: userLocation.lng
      }
    }
  } : undefined;

  try {
    const response = await generateWithRetry(modelId, {
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        tools,
        toolConfig,
      },
    });

    const text = response.text || "No venues found.";
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] || [];

    return { text, chunks };
  } catch (error) {
    console.error("Error searching venues:", error);
    throw error;
  }
};