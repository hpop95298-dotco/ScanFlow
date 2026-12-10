import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** Our text-size tokens (text-h1, text-body…) must not be confused with text colours. */
const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display-lg',
            'display',
            'h1',
            'h2',
            'h3',
            'body-lg',
            'body',
            'body-sm',
            'caption',
            'overline',
          ],
        },
      ],
    },
  },
});

/** Compose class names; later Tailwind classes win over earlier conflicting ones. */
export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs));
}
