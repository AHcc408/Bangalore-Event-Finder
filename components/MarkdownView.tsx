import React from 'react';

// A very basic markdown-to-HTML converter for this specific use case
// to avoid heavy external dependencies if possible, or just render structured text nicely.
// For complex apps, use react-markdown. Here we will use simple formatting.

export const MarkdownView: React.FC<{ content: string }> = ({ content }) => {
  const paragraphs = content.split('\n\n').filter(Boolean);

  return (
    <div className="prose prose-slate max-w-none text-slate-700 space-y-4">
      {paragraphs.map((p, i) => {
        // Simple bold handling
        const formatted = p.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Simple link handling (basic)
        const linked = formatted.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" class="text-indigo-600 underline">$1</a>');

        return <p key={i} dangerouslySetInnerHTML={{ __html: linked }} className="leading-relaxed" />;
      })}
    </div>
  );
};
