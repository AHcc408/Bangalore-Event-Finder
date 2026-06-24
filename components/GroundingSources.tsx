import React from 'react';
import { GroundingChunk } from '../types';
import { ExternalLink, MapPin } from 'lucide-react';

interface GroundingSourcesProps {
  chunks: GroundingChunk[];
}

export const GroundingSources: React.FC<GroundingSourcesProps> = ({ chunks }) => {
  if (!chunks || chunks.length === 0) return null;

  // De-duplicate URLs
  const uniqueChunks = chunks.filter((chunk, index, self) =>
    index === self.findIndex((t) => (
      (t.web?.uri === chunk.web?.uri && t.maps?.uri === chunk.maps?.uri)
    ))
  );

  return (
    <div className="mt-6 pt-4 border-t border-slate-200">
      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
        Sources & Verification
      </h4>
      <div className="flex flex-wrap gap-2">
        {uniqueChunks.map((chunk, idx) => {
          if (chunk.web) {
            return (
              <a
                key={idx}
                href={chunk.web.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-slate-200 rounded-full text-xs text-slate-600 hover:text-blue-600 hover:border-blue-200 transition-colors shadow-sm"
              >
                <ExternalLink className="w-3 h-3" />
                <span className="truncate max-w-[150px]">{chunk.web.title || "Source"}</span>
              </a>
            );
          }
          if (chunk.maps) {
            return (
              <a
                key={idx}
                href={chunk.maps.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-slate-200 rounded-full text-xs text-slate-600 hover:text-green-600 hover:border-green-200 transition-colors shadow-sm"
              >
                <MapPin className="w-3 h-3" />
                <span className="truncate max-w-[150px]">{chunk.maps.title || "Location"}</span>
              </a>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
};
