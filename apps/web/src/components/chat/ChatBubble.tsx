import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ChatBubbleProps {
  mine: boolean;
  author: string;
  time: string;
  showAuthor: boolean;
  children: ReactNode;
}

export function ChatBubble({ mine, author, time, showAuthor, children }: ChatBubbleProps) {
  return (
    <li className={cn('flex flex-col gap-0.5', mine ? 'items-end' : 'items-start')}>
      {showAuthor && !mine && (
        <span className="px-3 text-xs font-medium text-muted-foreground">{author}</span>
      )}
      <div
        className={cn(
          'max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-xs',
          mine
            ? 'rounded-br-md bg-primary text-primary-foreground'
            : 'rounded-bl-md bg-card ring-1 ring-border',
        )}
      >
        <span className="sr-only">
          {author} · {time}
        </span>
        {children}
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 block text-right text-[10px]',
            mine ? 'text-primary-foreground/70' : 'text-muted-foreground',
          )}
        >
          {time}
        </span>
      </div>
    </li>
  );
}
