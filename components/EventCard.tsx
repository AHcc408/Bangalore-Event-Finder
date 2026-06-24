import React from 'react';
import { ParsedEvent, UserProfile } from '../types';
import { Calendar, MapPin, ExternalLink, Ticket, CalendarPlus, Zap, ClipboardCopy } from 'lucide-react';

interface EventCardProps {
  event: ParsedEvent;
  userProfile: UserProfile | null;
  onOpenProfile: () => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, userProfile, onOpenProfile }) => {
  const downloadIcs = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering the card click
    if (!event.isoDate) {
        alert("Sorry, exact date information is not available for this event.");
        return;
    }

    // Parse ISO date
    const startDate = new Date(event.isoDate);
    if (isNaN(startDate.getTime())) {
         alert("Invalid date format.");
         return;
    }

    // Default duration 2 hours if not specified
    const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

    const formatICSDate = (date: Date) => {
        return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `DTSTART:${formatICSDate(startDate)}`,
      `DTEND:${formatICSDate(endDate)}`,
      `SUMMARY:${event.title}`,
      `DESCRIPTION:${event.description}\\n\\nRegister here: ${event.link}`,
      `LOCATION:${event.location}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${event.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleQuickRegister = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!userProfile) {
        onOpenProfile();
        return;
    }

    // Heuristic: Check for email in description or link
    const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/i;
    const emailMatchDesc = event.description.match(emailRegex);
    const emailMatchLink = (!event.link.startsWith('http://') && !event.link.startsWith('https://')) ? event.link.match(emailRegex) : null;
    const linkIsMailto = event.link.toLowerCase().startsWith('mailto:');
    const hasWebLink = event.link.startsWith('http://') || event.link.startsWith('https://') || (!linkIsMailto && !emailMatchLink && event.link.length > 0);

    if (linkIsMailto || emailMatchLink || (emailMatchDesc && !hasWebLink)) {
        // Handle Email Registration
        let targetEmail = '';
        if (linkIsMailto) {
            targetEmail = event.link.replace(/^mailto:/i, '');
        } else if (emailMatchLink) {
            targetEmail = emailMatchLink[0];
        } else if (emailMatchDesc) {
            targetEmail = emailMatchDesc[0];
        }
        
        const subject = encodeURIComponent(`Registration for ${event.title}`);
        const body = encodeURIComponent(`Hi,\n\nI would like to register for ${event.title}.\n\nName: ${userProfile.name}\nEmail: ${userProfile.email}\nPhone: ${userProfile.phone}\nOrganization: ${userProfile.organization}\n\nThanks,\n${userProfile.name}`);
        
        window.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
    } else {
        // Handle Web Registration
        const clipboardText = `Name: ${userProfile.name}\nEmail: ${userProfile.email}\nPhone: ${userProfile.phone}\nOrg: ${userProfile.organization}`;
        
        const validLink = (!event.link.startsWith('http://') && !event.link.startsWith('https://')) 
            ? `https://${event.link}` 
            : event.link;

        try {
            await navigator.clipboard.writeText(clipboardText);
            
            const newWindow = window.open(validLink, '_blank');
            if (!newWindow) {
                alert("Please allow popups to open the registration page.");
            } else {
                // Helpful alert to guide user
                alert(`Redirecting to registration page...\n\n📋 Your details have been copied to the clipboard!\n\nUse Ctrl+V (or Cmd+V) to paste them into the form.`);
            }
        } catch (err) {
            console.error("Clipboard write failed", err);
            // Fallback if clipboard fails
            window.open(validLink, '_blank');
        }
    }
  };

  const canRegister = event.link || event.description.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/i);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow duration-300 flex flex-col h-full overflow-hidden group">
      {/* Main card body is now clickable for quick registration */}
      <div 
        className={`p-5 flex-1 ${canRegister ? 'cursor-pointer' : ''}`} 
        onClick={canRegister ? handleQuickRegister : undefined}
        title={canRegister ? "Click to Quick Register" : ""}
      >
        <div className="flex justify-between items-start mb-2">
          <h3 className={`font-bold text-lg text-slate-800 leading-tight ${canRegister ? 'group-hover:text-indigo-600 transition-colors' : ''}`}>
            {event.title}
          </h3>
        </div>
        
        <div className="space-y-2 mb-4">
            {event.date && (
                <div className="flex items-center text-sm text-slate-600">
                    <Calendar className="w-4 h-4 mr-2 text-indigo-500 shrink-0" />
                    <span>{event.date}</span>
                </div>
            )}
            {event.location && (
                <div className="flex items-center text-sm text-slate-600">
                    <MapPin className="w-4 h-4 mr-2 text-indigo-500 shrink-0" />
                    <span className="line-clamp-1">{event.location}</span>
                </div>
            )}
        </div>

        <p className="text-sm text-slate-500 mb-4 line-clamp-3 leading-relaxed">
          {event.description}
        </p>
      </div>

      <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 grid grid-cols-[1fr_auto_auto] gap-2">
         {canRegister ? (
            <button
              onClick={handleQuickRegister}
              className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm shadow-sm"
              title="Auto-fills email or copies details for web forms"
            >
              <Zap className="w-4 h-4 fill-white" />
              Quick Register
            </button>
         ) : (
            <span className="flex items-center justify-center gap-2 bg-slate-100 text-slate-400 font-medium py-2 px-4 rounded-lg text-sm cursor-not-allowed">
                <Ticket className="w-4 h-4" />
                No Link
            </span>
         )}

         {event.link && (
            <a
                href={
                    event.link.toLowerCase().startsWith('mailto:') 
                        ? event.link 
                        : (!event.link.startsWith('http://') && !event.link.startsWith('https://'))
                            ? (event.link.match(/^([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)$/i)
                                ? `mailto:${event.link}`
                                : `https://${event.link}`)
                            : event.link
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()} 
                title="Visit Website"
                className="flex items-center justify-center p-2 bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 rounded-lg transition-colors"
            >
                <ExternalLink className="w-5 h-5" />
            </a>
         )}
         
         {event.isoDate && (
             <button
                onClick={downloadIcs}
                title="Add to Calendar"
                className="flex items-center justify-center p-2 bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 rounded-lg transition-colors"
             >
                <CalendarPlus className="w-5 h-5" />
             </button>
         )}
      </div>
    </div>
  );
};