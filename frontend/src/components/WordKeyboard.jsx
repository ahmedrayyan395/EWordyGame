const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

export default function WordKeyboard({ onKey, disabled, highlightedLetter }) {
  return (
    <div className="word-keyboard" aria-label="On-screen keyboard">
      {KEY_ROWS.map((row, rowIndex) => (
        <div className="key-row" key={row}>
          {rowIndex === 2 && (
            <button type="button" className="key special" onClick={() => onKey("Enter")} disabled={disabled}>
              Enter
            </button>
          )}
          {row.split("").map((letter) => (
            <button
              type="button"
              className={`key${letter === highlightedLetter ? " known" : ""}`}
              key={letter}
              onClick={() => onKey(letter)}
              disabled={disabled}
              aria-label={letter}
            >
              {letter}
            </button>
          ))}
          {rowIndex === 2 && (
            <button type="button" className="key special delete-key" onClick={() => onKey("Backspace")} disabled={disabled}
              aria-label="Delete last letter">
              ⌫
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
