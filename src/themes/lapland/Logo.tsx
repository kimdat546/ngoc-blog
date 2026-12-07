import { cloverSvg } from '@/components/clover';

/**
 * Christmas mark: the site's 4-leaf clover (same as the forest logo) wearing a Santa hat, with a red
 * bow on the stem and two snowflakes (feedback 07/12 #8). `mono` = white clover for the header over the hero.
 */
export function LaplandMark({ className, mono = false }: { className?: string; mono?: boolean }) {
  return (
    <span
      className={`inline-block [&>svg]:w-full [&>svg]:h-full ${className ?? ''}`}
      aria-hidden="true"
      style={mono ? { filter: 'drop-shadow(0 1px 3px rgba(0,0,0,.45))' } : undefined}
      dangerouslySetInnerHTML={{ __html: cloverSvg('christmas', { mono }) }}
    />
  );
}
