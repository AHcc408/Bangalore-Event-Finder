import React, { useState, useEffect } from 'react';
import { Search, Map, Calendar, Sparkles, Building, Menu, X, Filter, Star, Wallet, Car, Wifi, UserCircle } from 'lucide-react';
import { searchEvents, searchVenues } from './services/geminiService';
import { SearchState, ParsedEvent, ParsedVenue, VenueFilters, UserProfile } from './types';
import { EventCard } from './components/EventCard';
import { VenueCard } from './components/VenueCard';
import { GroundingSources } from './components/GroundingSources';
import { MarkdownView } from './components/MarkdownView';
import { ProfileModal } from './components/ProfileModal';

const SUGGESTIONS = [
  "Hackathons next month",
  "Tech Conferences",
  "Electronics Eng Conferences",
  "Electrical Workshops",
  "College Fests",
  "AI Workshops",
  "Music Concerts",
  "Startup Summits"
];

const VENUE_SUGGESTIONS = [
  "Convention Centers",
  "Tech Parks",
  "Co-working spaces",
  "Auditoriums",
  "College Campus Venues"
];

export default function App() {
  const [state, setState] = useState<SearchState>({
    isLoading: false,
    query: '',
    rawResponse: '',
    parsedEvents: [],
    parsedVenues: [],
    groundingChunks: [],
    error: null,
    mode: 'events',
  });

  const [venueFilters, setVenueFilters] = useState<VenueFilters>({
    minRating: 'Any',
    priceLevel: 'Any',
    amenities: []
  });

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('userProfile');
    if (saved) {
      try {
        setUserProfile(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse profile");
      }
    }
  }, []);

  const handleSaveProfile = (profile: UserProfile) => {
    setUserProfile(profile);
    localStorage.setItem('userProfile', JSON.stringify(profile));
  };

  const parseEventsFromText = (text: string): ParsedEvent[] => {
    const events: ParsedEvent[] = [];
    const rawEvents = text.split('---EVENT---').map(s => s.trim()).filter(Boolean);

    for (const raw of rawEvents) {
      const titleMatch = raw.match(/Title:\s*(.+)/i);
      const dateMatch = raw.match(/Date:\s*(.+)/i);
      const isoDateMatch = raw.match(/ISODate:\s*(.+)/i);
      const locationMatch = raw.match(/Location:\s*(.+)/i);
      const descMatch = raw.match(/Description:\s*(.+)/i);
      const linkMatch = raw.match(/Link:\s*(.+)/i);

      if (titleMatch) {
        let parsedLink = linkMatch ? linkMatch[1].trim() : '';
        
        // Extract URL from markdown format [text](url)
        const mdMatch = parsedLink.match(/\[.*?\]\((.*?)\)/);
        if (mdMatch) {
            parsedLink = mdMatch[1];
        } else {
            // Extract plain URL, mailto, or email if there's extra text
            const urlMatch = parsedLink.match(/(https?:\/\/[^\s]+|mailto:[^\s]+|[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s]*)/);
            if (urlMatch) {
                parsedLink = urlMatch[1];
            } else {
                // If it doesn't look like a URL at all, clear it
                parsedLink = '';
            }
        }
        
        // Clean up trailing punctuation
        parsedLink = parsedLink.replace(/[.,;)]$/, '');

        events.push({
          title: titleMatch[1].trim(),
          date: dateMatch ? dateMatch[1].trim() : 'Date not specified',
          isoDate: isoDateMatch ? isoDateMatch[1].trim() : undefined,
          location: locationMatch ? locationMatch[1].trim() : 'Bangalore',
          description: descMatch ? descMatch[1].trim() : '',
          link: parsedLink,
        });
      }
    }
    return events;
  };

  const parseVenuesFromText = (text: string): ParsedVenue[] => {
    const venues: ParsedVenue[] = [];
    const rawVenues = text.split('---VENUE---').map(s => s.trim()).filter(Boolean);

    for (const raw of rawVenues) {
      const nameMatch = raw.match(/Name:\s*(.+)/i);
      const ratingMatch = raw.match(/Rating:\s*(.+)/i);
      const typeMatch = raw.match(/Type:\s*(.+)/i);
      const locationMatch = raw.match(/Location:\s*(.+)/i);
      const descMatch = raw.match(/Description:\s*(.+)/i);
      const imagesMatch = raw.match(/Images:\s*(.+)/i);

      if (nameMatch) {
        venues.push({
          name: nameMatch[1].trim(),
          rating: ratingMatch ? ratingMatch[1].trim() : 'N/A',
          type: typeMatch ? typeMatch[1].trim() : '',
          location: locationMatch ? locationMatch[1].trim() : 'Bangalore',
          description: descMatch ? descMatch[1].trim() : '',
          images: imagesMatch ? imagesMatch[1].split(',').map(s => s.trim()).filter(url => url.startsWith('http')) : [],
        });
      }
    }
    return venues;
  };

  const handleSearch = async (overrideQuery?: string) => {
    const searchQuery = overrideQuery || state.query;
    if (!searchQuery.trim()) return;

    setState(prev => ({ 
        ...prev, 
        isLoading: true, 
        error: null, 
        parsedEvents: [], 
        parsedVenues: [], 
        groundingChunks: [],
        rawResponse: '', 
        query: searchQuery 
    }));

    try {
      if (state.mode === 'events') {
        const result = await searchEvents(searchQuery);
        const parsed = parseEventsFromText(result.text);
        setState(prev => ({
          ...prev,
          isLoading: false,
          rawResponse: result.text,
          parsedEvents: parsed,
          parsedVenues: [],
          groundingChunks: result.chunks
        }));
      } else {
        // Venue Mode
        let loc = undefined;
        try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
            });
            loc = { lat: position.coords.latitude, lng: position.coords.longitude };
        } catch (e) {
            console.warn("Location permission denied or timeout, proceeding without specific lat/lng");
        }

        const result = await searchVenues(searchQuery, loc, venueFilters);
        const parsed = parseVenuesFromText(result.text);
        
        setState(prev => ({
          ...prev,
          isLoading: false,
          rawResponse: result.text,
          parsedEvents: [],
          parsedVenues: parsed,
          groundingChunks: result.chunks
        }));
      }
    } catch (err) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: "Failed to fetch results. Please try again later."
      }));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const toggleAmenity = (amenity: string) => {
    setVenueFilters(prev => {
        const exists = prev.amenities.includes(amenity);
        return {
            ...prev,
            amenities: exists 
                ? prev.amenities.filter(a => a !== amenity)
                : [...prev.amenities, amenity]
        };
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <ProfileModal 
        isOpen={isProfileOpen} 
        onClose={() => setIsProfileOpen(false)} 
        onSave={handleSaveProfile}
        initialProfile={userProfile}
      />

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 p-2 rounded-lg">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl text-slate-800 tracking-tight">Bengaluru<span className="text-indigo-600">Buzz</span></span>
            </div>
            
            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    <button
                        onClick={() => setState(s => ({ ...s, mode: 'events', parsedEvents: [], parsedVenues: [], rawResponse: '' }))}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${state.mode === 'events' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Find Events
                    </button>
                    <button
                        onClick={() => setState(s => ({ ...s, mode: 'venues', parsedEvents: [], parsedVenues: [], rawResponse: '' }))}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${state.mode === 'venues' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Find Venues
                    </button>
                </div>

                <div className="h-6 w-px bg-slate-200"></div>

                <button 
                    onClick={() => setIsProfileOpen(true)}
                    className="flex items-center gap-2 text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors"
                    title="Setup Auto-Fill Profile"
                >
                    <UserCircle className="w-5 h-5" />
                    {userProfile ? 'Edit Profile' : 'Setup Profile'}
                </button>
            </div>

            {/* Mobile Menu Button */}
             <div className="md:hidden">
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-slate-500 p-2">
                {mobileMenuOpen ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </div>
        
        {/* Mobile Nav */}
        {mobileMenuOpen && (
           <div className="md:hidden border-t border-slate-100 bg-white p-4 flex flex-col gap-2">
              <button
                    onClick={() => { setState(s => ({ ...s, mode: 'events' })); setMobileMenuOpen(false); }}
                    className={`px-4 py-3 rounded-md text-left text-sm font-medium ${state.mode === 'events' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'}`}
                >
                    Find Events
                </button>
                <button
                    onClick={() => { setState(s => ({ ...s, mode: 'venues' })); setMobileMenuOpen(false); }}
                    className={`px-4 py-3 rounded-md text-left text-sm font-medium ${state.mode === 'venues' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'}`}
                >
                    Find Venues
                </button>
                <div className="border-t border-slate-100 my-2"></div>
                <button
                    onClick={() => { setIsProfileOpen(true); setMobileMenuOpen(false); }}
                    className="px-4 py-3 rounded-md text-left text-sm font-medium text-slate-600 flex items-center gap-2"
                >
                    <UserCircle className="w-4 h-4" />
                    {userProfile ? 'Edit Profile' : 'Setup Auto-Fill Profile'}
                </button>
           </div>
        )}
      </header>

      {/* Hero / Search Section */}
      <div className="bg-indigo-900 pb-16 pt-12 px-4 sm:px-6 lg:px-8 shadow-xl">
        <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
                {state.mode === 'events' ? 'Discover Upcoming Events in Bangalore' : 'Find Best Venues & Buildings'}
            </h1>
            <p className="text-indigo-200 text-lg mb-8 max-w-2xl mx-auto">
                {state.mode === 'events' 
                    ? "Hackathons, workshops, conferences, and college fests. Get registration links instantly."
                    : "Locate convention centers, tech parks, and auditoriums powered by Google Maps."}
            </p>

            <div className="relative max-w-2xl mx-auto">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    {state.mode === 'events' ? <Calendar className="h-5 w-5 text-slate-400" /> : <Building className="h-5 w-5 text-slate-400" />}
                </div>
                <input
                    type="text"
                    className="block w-full pl-10 pr-4 py-4 border-transparent rounded-xl leading-5 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-indigo-600 shadow-lg text-lg"
                    placeholder={state.mode === 'events' ? "e.g., Hackathons this weekend..." : "e.g., Tech parks near Indiranagar..."}
                    value={state.query}
                    onChange={(e) => setState(prev => ({ ...prev, query: e.target.value }))}
                    onKeyDown={handleKeyDown}
                />
                <button 
                    onClick={() => handleSearch()}
                    disabled={state.isLoading}
                    className="absolute inset-y-2 right-2 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                >
                    {state.isLoading ? 'Searching...' : 'Search'}
                    {!state.isLoading && <Search className="w-4 h-4" />}
                </button>
            </div>

            {/* Venue Filters UI */}
            {state.mode === 'venues' && (
                <div className="mt-6 max-w-2xl mx-auto bg-indigo-800/30 backdrop-blur-sm p-4 rounded-xl border border-indigo-700/50 animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center text-sm text-indigo-100">
                        <div className="flex items-center gap-2 min-w-[70px]">
                            <Filter className="w-4 h-4 text-indigo-300" />
                            <span className="font-medium">Filters:</span>
                        </div>
                        
                        <div className="flex flex-wrap gap-3 w-full">
                            {/* Rating */}
                            <div className="relative">
                                <select 
                                    value={venueFilters.minRating}
                                    onChange={(e) => setVenueFilters({...venueFilters, minRating: e.target.value})}
                                    className="appearance-none bg-indigo-900/80 border border-indigo-600 rounded-lg pl-8 pr-8 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-400 text-sm hover:bg-indigo-800/80 transition-colors cursor-pointer"
                                >
                                    <option value="Any">Any Rating</option>
                                    <option value="3.5+">3.5+ Stars</option>
                                    <option value="4.0+">4.0+ Stars</option>
                                    <option value="4.5+">4.5+ Stars</option>
                                </select>
                                <Star className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-yellow-400 pointer-events-none" />
                            </div>

                            {/* Price */}
                            <div className="relative">
                                <select 
                                    value={venueFilters.priceLevel}
                                    onChange={(e) => setVenueFilters({...venueFilters, priceLevel: e.target.value})}
                                    className="appearance-none bg-indigo-900/80 border border-indigo-600 rounded-lg pl-8 pr-8 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-400 text-sm hover:bg-indigo-800/80 transition-colors cursor-pointer"
                                >
                                    <option value="Any">Any Price</option>
                                    <option value="Budget">Budget</option>
                                    <option value="Moderate">Moderate</option>
                                    <option value="Luxury">Luxury</option>
                                </select>
                                <Wallet className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-green-400 pointer-events-none" />
                            </div>

                            <div className="h-6 w-px bg-indigo-700 hidden sm:block mx-1"></div>

                            {/* Amenities Toggles */}
                            <button
                                onClick={() => toggleAmenity('Parking')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${venueFilters.amenities.includes('Parking') ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm' : 'bg-indigo-900/50 border-indigo-600 text-indigo-300 hover:bg-indigo-800 hover:text-indigo-100'}`}
                            >
                                <Car className="w-3.5 h-3.5" /> Parking
                            </button>

                            <button
                                onClick={() => toggleAmenity('WiFi')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${venueFilters.amenities.includes('WiFi') ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm' : 'bg-indigo-900/50 border-indigo-600 text-indigo-300 hover:bg-indigo-800 hover:text-indigo-100'}`}
                            >
                                <Wifi className="w-3.5 h-3.5" /> WiFi
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Suggestions Chips */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
                {(state.mode === 'events' ? SUGGESTIONS : VENUE_SUGGESTIONS).map((sugg) => (
                    <button
                        key={sugg}
                        onClick={() => handleSearch(sugg)}
                        className="px-3 py-1 bg-indigo-800/50 hover:bg-indigo-700 text-indigo-100 text-sm rounded-full border border-indigo-700 transition-all"
                    >
                        {sugg}
                    </button>
                ))}
            </div>
        </div>
      </div>

      {/* Results Section */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 -mt-8">
        
        {state.error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                {state.error}
            </div>
        )}

        {state.isLoading && (
            <div className="flex flex-col items-center justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                <p className="text-slate-500 animate-pulse">Scanning the web for {state.mode === 'events' ? 'events' : 'venues'}...</p>
            </div>
        )}

        {!state.isLoading && state.rawResponse && (
            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 min-h-[400px]">
                 
                 <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-slate-800">
                        {state.mode === 'events' 
                            ? (state.parsedEvents.length > 0 ? `Found ${state.parsedEvents.length} Events` : 'Search Results')
                            : (state.parsedVenues.length > 0 ? `Found ${state.parsedVenues.length} Venues` : 'Search Results')
                        }
                    </h2>
                    <span className="text-xs font-medium px-2 py-1 bg-slate-100 text-slate-500 rounded border border-slate-200">
                        Powered by Google Gemini
                    </span>
                 </div>

                {/* Display Results */}
                {state.mode === 'events' && state.parsedEvents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {state.parsedEvents.map((event, idx) => (
                            <EventCard 
                                key={idx} 
                                event={event} 
                                userProfile={userProfile}
                                onOpenProfile={() => setIsProfileOpen(true)}
                            />
                        ))}
                    </div>
                ) : state.mode === 'venues' && state.parsedVenues.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                         {state.parsedVenues.map((venue, idx) => (
                            <VenueCard key={idx} venue={venue} />
                        ))}
                    </div>
                ) : (
                    /* Fallback to text view */
                    <div className="prose prose-lg max-w-none text-slate-600 bg-slate-50 p-6 rounded-xl border border-slate-100">
                        <MarkdownView content={state.rawResponse} />
                    </div>
                )}

                {/* Always show grounding sources */}
                <GroundingSources chunks={state.groundingChunks} />

            </div>
        )}

        {!state.isLoading && !state.rawResponse && (
            <div className="text-center py-20">
                <div className="inline-block p-4 rounded-full bg-slate-100 mb-4">
                    <Map className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">Start your search</h3>
                <p className="text-slate-500 mt-1 max-w-md mx-auto">
                    Search for specifically what you are interested in. Try "AI Hackathons in Indiranagar" or "Tech Summits next week".
                </p>
            </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-auto py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
            <p>&copy; {new Date().getFullYear()} BengaluruBuzz. All rights reserved.</p>
            <p className="mt-1">Events are subject to change. Always check the official registration link.</p>
        </div>
      </footer>
    </div>
  );
}