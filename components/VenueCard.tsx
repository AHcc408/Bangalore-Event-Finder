import React, { useState } from 'react';
import { ParsedVenue } from '../types';
import { MapPin, Navigation, Building2, Share2, ChevronLeft, ChevronRight } from 'lucide-react';

interface VenueCardProps {
  venue: ParsedVenue;
}

export const VenueCard: React.FC<VenueCardProps> = ({ venue }) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.name + ' ' + venue.location + ' Bangalore')}`;

  const getRatingColor = (ratingStr: string) => {
    const rating = parseFloat(ratingStr);
    if (isNaN(rating)) return 'text-slate-400';
    if (rating >= 4.5) return 'text-yellow-500';
    if (rating >= 4.0) return 'text-yellow-400';
    return 'text-yellow-300';
  };

  const handleShare = async () => {
    const shareData = {
      title: venue.name,
      text: `Check out ${venue.name} in Bangalore! ${venue.description}`,
      url: googleMapsUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}\nLocation: ${shareData.url}`);
        alert('Venue details copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };
  
  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    if (venue.images && venue.images.length > 0) {
        setCurrentImageIndex((prev) => (prev + 1) % venue.images!.length);
    }
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    if (venue.images && venue.images.length > 0) {
        setCurrentImageIndex((prev) => (prev - 1 + venue.images!.length) % venue.images!.length);
    }
  };

  const hasImages = venue.images && venue.images.length > 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow duration-300 flex flex-col h-full overflow-hidden group">
      
      {/* Image Carousel */}
      {hasImages && (
        <div className="relative h-48 w-full bg-slate-100 overflow-hidden group/image">
            <img 
                src={venue.images![currentImageIndex]} 
                alt={`${venue.name} view ${currentImageIndex + 1}`}
                className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                onError={(e) => {
                    // Fallback if image fails to load
                    (e.target as HTMLImageElement).style.display = 'none';
                }}
            />
            
            {venue.images!.length > 1 && (
                <>
                    <button 
                        onClick={prevImage}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-1 rounded-full opacity-0 group-hover/image:opacity-100 transition-opacity"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button 
                        onClick={nextImage}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-1 rounded-full opacity-0 group-hover/image:opacity-100 transition-opacity"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                    
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                        {venue.images!.map((_, idx) => (
                            <div 
                                key={idx}
                                className={`w-1.5 h-1.5 rounded-full ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
      )}

      <div className="p-5 flex-1">
        <div className="flex justify-between items-start mb-2 gap-2">
          <h3 className="font-bold text-lg text-slate-800 leading-tight group-hover:text-indigo-700 transition-colors">
            {venue.name}
          </h3>
          {venue.rating && venue.rating !== 'N/A' && (
            <div className="flex items-center bg-slate-50 px-2 py-1 rounded text-xs font-semibold shrink-0 border border-slate-100">
               <span className={`mr-1 ${getRatingColor(venue.rating)}`}>★</span>
               <span className="text-slate-700">{venue.rating}</span>
            </div>
          )}
        </div>
        
        <div className="flex flex-wrap gap-2 mb-3">
            {venue.type && (
                <span className="inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    <Building2 className="w-3 h-3 mr-1" />
                    {venue.type}
                </span>
            )}
        </div>

        <div className="space-y-2 mb-4">
            {venue.location && (
                <div className="flex items-start text-sm text-slate-600">
                    <MapPin className="w-4 h-4 mr-2 text-indigo-500 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{venue.location}</span>
                </div>
            )}
        </div>

        <p className="text-sm text-slate-500 mb-4 line-clamp-3 leading-relaxed">
          {venue.description}
        </p>
      </div>

      <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex gap-2">
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 text-slate-600 font-medium py-2 px-4 rounded-lg transition-all text-sm shadow-sm hover:shadow"
            >
              <Navigation className="w-4 h-4" />
              View on Map
            </a>
            <button
                onClick={handleShare}
                title="Share Venue"
                className="flex items-center justify-center px-3 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 text-slate-600 rounded-lg transition-all shadow-sm hover:shadow"
            >
                <Share2 className="w-4 h-4" />
            </button>
      </div>
    </div>
  );
};