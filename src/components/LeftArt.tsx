export function LeftArt() {
  return (
    <svg
      className="home-art home-art--left"
      viewBox="0 0 520 620"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id="left-arch">
          <path d="M37 284V139c0-59 42-101 101-101h33c59 0 101 42 101 101v145H37Z" />
        </clipPath>
        <clipPath id="left-round">
          <path d="M306 91c62-16 132 19 143 84 11 67-35 132-99 139-67 7-116-44-111-111 4-50 20-100 67-112Z" />
        </clipPath>
        <clipPath id="left-paper">
          <path d="m31 383 19-9 13 5 17-8 18 7 15-6 15 8 14-4 17 10-2 172-12 8-17-5-17 8-16-5-17 8-15-6-16 4-15-10Z" />
        </clipPath>
        <filter id="left-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="1" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 .13" />
          </feComponentTransfer>
        </filter>
        <pattern id="left-paper-grain" width="72" height="72" patternUnits="userSpaceOnUse">
          <rect width="72" height="72" fill="#FFF8E8" filter="url(#left-grain)" />
        </pattern>
      </defs>

      <path d="M8 568c92-70 153 38 248-24 39-25 46-62 76-77" stroke="#C9A6FF" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
      <path d="m322 466 11-2-5 10" stroke="#C9A6FF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      <g transform="rotate(-3 164 176)">
        <path d="M42 291V144C42 82 86 39 146 39h28c64 0 105 42 105 105v147H42Z" fill="#F3C75B" stroke="#30263C" strokeWidth="5" />
        <path d="M36 287V141C36 80 82 34 143 34h28" stroke="#EC4899" strokeWidth="2" opacity=".8" />
        <g clipPath="url(#left-arch)">
          <path d="M34 184c35-67 194-91 258-8v142H34V184Z" fill="#77B9AA" />
          <path d="M95 289c5-67 37-102 75-102 41 0 72 35 78 102H95Z" fill="#573B83" />
          <path d="M114 160c-7-36 11-75 50-78 46-4 65 34 59 78l-8 46c-5 31-23 51-51 49-26-2-45-24-49-54l-1-41Z" fill="#9E5E43" />
          <path d="M106 162c-8-44 10-84 42-94 19-6 39 0 50 14 29 6 39 34 30 77l-14-23-8-28c-25 19-56 26-90 21l-5 35-5-2Z" fill="#30263C" />
          <path d="M113 119c-21-19-9-47 10-49 14-25 42-24 53-8 23-19 53-1 48 22 21 3 28 24 16 42l-16 9-5-24c-25 11-52 15-80 9l-8 25-18-26Z" fill="#30263C" />
          <path d="M134 165c8-6 16-6 23 0m21-1c7-6 15-6 22 0" stroke="#30263C" strokeWidth="4" strokeLinecap="round" />
          <path d="M158 190c9 5 19 5 28 0" stroke="#633728" strokeWidth="3" strokeLinecap="round" />
          <path d="M132 177c2 4 5 6 9 6m55-1c4-1 7-3 9-7" stroke="#F0A27E" strokeWidth="3" strokeLinecap="round" />
        </g>
        <rect x="42" y="39" width="237" height="252" fill="url(#left-paper-grain)" opacity=".19" clipPath="url(#left-arch)" />
      </g>

      <g transform="rotate(4 382 184)">
        <path d="M299 104c12-48 61-75 109-61 47 14 70 67 52 114l-18 50c-18 48-65 77-112 56-46-21-63-69-44-116l13-43Z" fill="#EC9F91" stroke="#30263C" strokeWidth="5" />
        <g clipPath="url(#left-round)">
          <path d="M277 214c47-65 126-63 203-9v117H278V214Z" fill="#EB9D6B" />
          <path d="M317 308c4-62 29-97 62-98 37-1 68 35 74 98h-136Z" fill="#236A70" />
          <path d="M324 179c-6-34 7-63 37-68 37-7 54 22 52 58l-5 37c-4 24-20 41-43 40-24-1-39-19-41-43v-24Z" fill="#6F4437" />
          <path d="M315 166c-1-43 19-70 51-68 11-30 52-28 62 1 31 16 26 58 5 78l-12-34c-19 8-43 8-67 3l-13 34-15-14Z" fill="#332A32" />
          <path d="M330 188c8-6 15-6 22 0m24 0c7-6 15-6 21 0" stroke="#30263C" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="343" cy="193" r="13" stroke="#30263C" strokeWidth="3" />
          <circle cx="385" cy="193" r="13" stroke="#30263C" strokeWidth="3" />
          <path d="M356 193h16m-30 27c10 6 20 6 29 0" stroke="#30263C" strokeWidth="3" strokeLinecap="round" />
        </g>
        <path d="M300 104c13-48 61-75 109-61" stroke="#7C3AED" strokeWidth="2" opacity=".85" />
      </g>

      <g transform="rotate(2 113 469)">
        <path d="m31 383 19-9 13 5 17-8 18 7 15-6 15 8 14-4 17 10-2 172-12 8-17-5-17 8-16-5-17 8-15-6-16 4-15-10Z" fill="#F3C75B" stroke="#30263C" strokeWidth="5" />
        <g clipPath="url(#left-paper)">
          <path d="M25 500c32-53 117-67 169-10v104H25V500Z" fill="#AA6C4D" />
          <path d="M50 572c9-54 31-82 65-82 37 0 60 28 65 82H50Z" fill="#7451A6" />
          <path d="M74 462c-8-32 6-60 36-63 32-3 50 21 47 53l-4 35c-3 23-20 40-42 38-22-2-36-19-38-42l1-21Z" fill="#D8A07C" />
          <path d="M68 465c-11-42 5-78 39-80 8-18 35-22 52-4 17 17 9 48 1 61l-11-27c-20 11-44 14-69 9l-5 42-7-1Z" fill="#3E2C2F" />
          <circle cx="93" cy="470" r="13" stroke="#30263C" strokeWidth="3.5" />
          <circle cx="139" cy="470" r="13" stroke="#30263C" strokeWidth="3.5" />
          <path d="M106 470h20m-23 25c9 6 18 6 27 0m-34-37 12-1m26 0 11 1" stroke="#30263C" strokeWidth="3" strokeLinecap="round" />
          <path d="M79 523c13 11 28 17 47 17s33-6 44-17" stroke="#D8A07C" strokeWidth="3" opacity=".65" />
        </g>
        <path d="m31 383 19-9 13 5" stroke="#EC4899" strokeWidth="2" />
      </g>

      <g transform="rotate(-4 374 441)">
        <path d="M307 357c38-16 108 0 132 31 24 33 4 125-14 154-19 32-109 38-142 12-31-24-26-122-8-158 7-14 17-29 32-39Z" fill="#D8B8EC" stroke="#30263C" strokeWidth="5" />
        <path d="M307 357c38-16 108 0 132 31" stroke="#F3C75B" strokeWidth="2.5" />
        <path d="M288 477c36-46 119-47 168-4v100H288V477Z" fill="#E59C75" />
        <path d="M313 568c6-53 26-81 61-81 37 0 60 30 65 81H313Z" fill="#C44879" />
        <path d="M338 440c-4-31 13-54 39-54 30 0 43 23 40 52l-3 28c-3 23-18 38-39 37-21-1-35-16-36-39l-1-24Z" fill="#70483B" />
        <path d="M330 437c-8-33 10-64 39-66 15-18 41-13 51 3 16 26 3 58-4 64l-12-28c-20 8-40 8-60 1l-9 28-5-2Z" fill="#F1E5CF" stroke="#30263C" strokeWidth="3" />
        <path d="M346 449c7-5 13-5 19 0m23 0c6-5 13-5 19 0m-42 22c9 5 17 5 26 0" stroke="#30263C" strokeWidth="3" strokeLinecap="round" />
      </g>

      <g transform="rotate(-6 246 65)">
        <path d="M214 28c33-26 91-14 101 16 4 13-4 29-21 34l-3 20-18-13c-28 5-61-4-68-22-5-13-2-27 9-35Z" fill="#FFF8E8" stroke="#30263C" strokeWidth="3.5" />
        <text x="226" y="58" className="art-greeting">Kumusta!</text>
      </g>
      <g transform="rotate(5 429 318)">
        <path d="M394 286c21-17 67-12 78 8 6 11 1 23-11 30l-1 17-16-11c-24 3-48-4-53-18-3-9-2-20 3-26Z" fill="#FFF8E8" stroke="#30263C" strokeWidth="3" />
        <text x="410" y="314" className="art-greeting">Hola!</text>
      </g>
      <g transform="rotate(-8 206 348)">
        <path d="M171 319c24-14 67-4 74 17 4 12-4 24-17 28l-4 17-14-14c-23-1-45-12-46-27-1-8 1-16 7-21Z" fill="#FFF8E8" stroke="#30263C" strokeWidth="3" />
        <text x="190" y="349" className="art-greeting">Hello!</text>
      </g>

      <path d="m276 326 5 12 12 2-10 7 3 12-10-7-10 7 4-12-10-7 12-2 4-12Z" fill="#EC4899" stroke="#30263C" strokeWidth="2" strokeLinejoin="round" />
      <path d="M257 411c8-12 19-13 27-7m-28 15c7-7 15-8 22-4" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round" />
      <circle cx="283" cy="93" r="4" fill="#236A70" />
      <circle cx="288" cy="107" r="2.5" fill="#236A70" />
    </svg>
  )
}
