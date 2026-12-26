/**
 * Physical wall-mounted gallery display shelf:
 * angled top deck receiving overhead light, thick beveled anodized front fascia,
 * and soft cast wall shadow underneath.
 */
export function ShelfLedge({
  size = 'default',
  className = '',
}: {
  size?: 'default' | 'compact' | 'hero';
  className?: string;
}) {
  const deckClass =
    size === 'hero'
      ? 'shelf-deck-hero'
      : size === 'compact'
        ? 'shelf-deck-compact'
        : 'shelf-deck';
  const fasciaClass =
    size === 'hero'
      ? 'shelf-fascia-hero'
      : size === 'compact'
        ? 'shelf-fascia-compact'
        : 'shelf-fascia';

  return (
    <div className={`shelf-unit ${className}`} aria-hidden="true">
      <div className={deckClass} />
      <div className={fasciaClass} />
      <div className="shelf-shadow" />
    </div>
  );
}
