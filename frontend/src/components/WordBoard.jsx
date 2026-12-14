function changedIndex(current, guess) {
  const index = [...guess].findIndex((letter, position) => letter !== current[position]);
  return index < 0 ? -1 : index;
}

export default function WordBoard({ current, guess, selectedIndex, onSelectLetter, disabled = false }) {
  const word = guess || current;
  const changed = changedIndex(current.toLowerCase(), word.toLowerCase());

  return (
    <div className="word-board" aria-label="Current word">
      <div className="board-row" style={{ gridTemplateColumns: `repeat(${word.length}, minmax(0, 1fr))` }}>
        {word.toUpperCase().split("").map((letter, index) => (
          <button
            type="button"
            className={`board-tile filled${index === changed ? " changed" : ""}${index === selectedIndex ? " selected" : ""}`}
            key={index}
            onClick={() => onSelectLetter(index)}
            disabled={disabled}
            aria-label={`Letter ${index + 1}: ${letter}. Tap to select`}
            aria-pressed={index === selectedIndex}
          >
            {letter}
          </button>
        ))}
      </div>
    </div>
  );
}
