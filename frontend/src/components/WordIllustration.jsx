export default function WordIllustration({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 600 220"
      preserveAspectRatio="xMidYMid slice"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="word-art-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eee7ff" />
          <stop offset=".56" stopColor="#e9f6ff" />
          <stop offset="1" stopColor="#fff0df" />
        </linearGradient>
        <linearGradient id="word-art-mascot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffcf70" />
          <stop offset="1" stopColor="#ff9e72" />
        </linearGradient>
        <filter id="word-art-shadow" x="-.3" y="-.3" width="1.6" height="1.7">
          <feDropShadow dx="0" dy="7" stdDeviation="7" floodColor="#68539a" floodOpacity=".16" />
        </filter>
      </defs>

      <rect width="600" height="220" rx="28" fill="url(#word-art-bg)" />
      <circle cx="526" cy="27" r="73" fill="#fff" opacity=".34" />
      <circle cx="52" cy="195" r="68" fill="#fff" opacity=".34" />
      <path d="M0 166c87-36 145 22 230-2s137-52 214-22 115 18 156 2v76H0z" fill="#fff" opacity=".42" />

      <g filter="url(#word-art-shadow)">
        <g transform="rotate(-12 105 111)">
          <rect x="57" y="73" width="72" height="75" rx="19" fill="#fff" />
          <rect x="71" y="88" width="44" height="44" rx="14" fill="#c6f2e3" />
          <path d="m93 96 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#34b98c" />
        </g>
        <g transform="rotate(10 183 151)">
          <rect x="147" y="123" width="67" height="69" rx="18" fill="#fff" />
          <rect x="160" y="136" width="41" height="42" rx="13" fill="#ffdfaa" />
          <circle cx="180" cy="157" r="10" fill="#ff9f70" />
        </g>
        <g transform="rotate(9 498 110)">
          <rect x="462" y="72" width="72" height="75" rx="19" fill="#fff" />
          <rect x="476" y="87" width="44" height="44" rx="14" fill="#e1d6ff" />
          <path d="M488 100h20v5h-20zm0 10h14v5h-14z" fill="#8a63e8" />
        </g>
        <g transform="rotate(-9 420 151)">
          <rect x="386" y="124" width="65" height="67" rx="18" fill="#fff" />
          <rect x="399" y="137" width="39" height="40" rx="13" fill="#d5edff" />
          <path d="M410 157h17" stroke="#62aee7" strokeWidth="5" strokeLinecap="round" />
        </g>
      </g>

      <g fill="none" strokeLinecap="round">
        <path d="m267 34 4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#fff" stroke="#fff" />
        <path d="m350 53 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff" stroke="#fff" />
        <path d="m307 187 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff" stroke="#fff" />
      </g>
      <circle cx="232" cy="61" r="5" fill="#ff9a79" />
      <circle cx="370" cy="113" r="5" fill="#73cdb0" />
      <circle cx="251" cy="173" r="4" fill="#8d68e8" />
      <circle cx="351" cy="164" r="4" fill="#ffad68" />

      <g filter="url(#word-art-shadow)">
        <path d="M255 154c-19 9-27 21-24 29 2 5 10 3 21-5l11-9zm90 0c19 9 27 21 24 29-2 5-10 3-21-5l-11-9z" fill="#8f69ec" />
        <path d="M278 157h44v30c0 12-10 21-22 21s-22-9-22-21z" fill="#fff" />
        <path d="M278 181c0-12 10-22 22-22s22 10 22 22v6c0 12-10 21-22 21s-22-9-22-21z" fill="url(#word-art-mascot)" />
        <circle cx="300" cy="112" r="59" fill="url(#word-art-mascot)" />
        <path d="M260 108c0-21 17-38 40-38s40 17 40 38v11c0 21-17 38-40 38s-40-17-40-38z" fill="#fff8ed" />
        <ellipse cx="284" cy="111" rx="4.5" ry="6" fill="#433957" />
        <ellipse cx="316" cy="111" rx="4.5" ry="6" fill="#433957" />
        <circle cx="271" cy="125" r="6" fill="#ffac9e" opacity=".72" />
        <circle cx="329" cy="125" r="6" fill="#ffac9e" opacity=".72" />
        <path d="M291 127q9 10 18 0" fill="none" stroke="#79536b" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M280 53c5-14 17-21 20-21s15 7 20 21" fill="none" stroke="#8f69ec" strokeWidth="9" strokeLinecap="round" />
        <circle cx="300" cy="37" r="8" fill="#fff" />
      </g>
    </svg>
  );
}
