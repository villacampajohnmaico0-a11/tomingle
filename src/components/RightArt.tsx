export function RightArt() {
  return (
    <svg
      className="home-art home-art--right"
      viewBox="0 0 520 620"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id="right-circle">
          <path d="M115 57c67-12 131 35 132 101 0 66-48 120-112 116-62-4-100-55-91-117 7-49 23-90 71-100Z" />
        </clipPath>
        <clipPath id="right-arch">
          <path d="M285 286V148c0-62 42-104 101-104h21c63 0 104 42 104 104v138H285Z" />
        </clipPath>
        <clipPath id="right-paper">
          <path d="m42 359 15-9 17 5 14-8 18 5 16-7 16 9 15-5 18 12-4 181-15 7-14-6-17 7-17-7-15 7-16-7-18 5-16-12Z" />
        </clipPath>
        <filter id="right-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="1" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 .13" />
          </feComponentTransfer>
        </filter>
        <pattern id="right-paper-grain" width="72" height="72" patternUnits="userSpaceOnUse">
          <rect width="72" height="72" fill="#FFF8E8" filter="url(#right-grain)" />
        </pattern>
      </defs>

      <path d="M513 564c-85-60-150 27-247-18-37-17-48-57-79-72" stroke="#EC8BBC" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
      <path d="m183 470-11-2 5 10" stroke="#EC8BBC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      <g transform="rotate(4 150 168)">
        <path d="M48 77c44-42 130-32 174 8 35 32 41 89 16 137-25 48-92 67-145 39-56-29-85-126-45-184Z" fill="#93C7B9" stroke="#30263C" strokeWidth="5" />
        <g clipPath="url(#right-circle)">
          <path d="M32 195c42-58 126-73 220-17v119H32V195Z" fill="#F0B466" />
          <path d="M82 304c7-67 37-103 77-103s70 36 76 103H82Z" fill="#D95381" />
          <path d="M105 163c-6-39 12-69 48-72 38-3 55 25 52 62l-4 35c-3 25-21 45-47 44-26-1-43-20-46-46l-3-23Z" fill="#C78664" />
          <path d="M99 164c-7-43 8-80 41-86 24-18 57-3 63 23 20 17 10 54 2 72l-12-33c-22 10-52 12-78 6l-9 26-7-8Z" fill="#2D2930" />
          <path d="M106 125c-14-15-8-33 8-38 8-24 36-25 48-9 20-19 48-8 47 14 21 9 22 30 7 43l-12-18c-24 10-53 10-78 4l-10 20-10-16Z" fill="#2D2930" />
          <path d="M122 177c8-5 15-5 22 0m28 0c7-5 14-5 21 0m-44 27c9 6 19 6 29 0" stroke="#30263C" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        <path d="M48 77c44-42 130-32 174 8" stroke="#EC4899" strokeWidth="2" />
      </g>

      <g transform="rotate(-3 386 179)">
        <path d="M285 148c0-64 42-108 101-108h20c64 0 109 43 109 107v142H285V148Z" fill="#DDBB82" stroke="#30263C" strokeWidth="5" />
        <g clipPath="url(#right-arch)">
          <path d="M279 206c49-67 155-73 245-12v129H279V206Z" fill="#B786C9" />
          <path d="M314 297c5-64 34-100 72-100s69 37 73 100H314Z" fill="#D77C54" />
          <path d="M341 163c-7-36 12-67 47-68 39-1 56 26 53 62l-3 36c-3 25-23 43-49 42-26-1-44-21-46-47l-2-25Z" fill="#633F32" />
          <path d="M333 157c-3-46 18-76 54-76 14-21 47-15 58 4 21 15 24 50 2 77l-12-35c-22 8-48 10-73 5l-14 32-15-7Z" fill="#342A2B" />
          <path d="M341 178c8-6 16-6 23 0m33 0c7-6 15-6 22 0m-47 27c10 6 20 6 30 0" stroke="#30263C" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M361 135c14 7 31 7 49 1" stroke="#DDBB82" strokeWidth="3" strokeLinecap="round" />
        </g>
        <path d="M285 148c0-64 42-108 101-108" stroke="#EC4899" strokeWidth="2" />
      </g>

      <g transform="rotate(-3 121 455)">
        <path d="m42 359 15-9 17 5 14-8 18 5 16-7 16 9 15-5 18 12-4 181-15 7-14-6-17 7-17-7-15 7-16-7-18 5-16-12Z" fill="#F1D99B" stroke="#30263C" strokeWidth="5" />
        <g clipPath="url(#right-paper)">
          <path d="M32 487c43-46 122-55 178-12v94H32V487Z" fill="#536B91" />
          <path d="M54 573c7-52 30-80 66-80s58 28 66 80H54Z" fill="#28736E" />
          <path d="M82 452c-7-31 8-56 37-59 31-3 47 20 45 51l-3 33c-2 22-18 39-40 38-22-1-37-18-39-41v-22Z" fill="#805342" />
          <path d="M74 458c-6-40 8-74 39-78 16-21 47-12 55 9 21 15 16 49 5 67l-10-31c-22 9-44 10-67 5l-13 31-9-3Z" fill="#E7D7B5" stroke="#30263C" strokeWidth="3" />
          <path d="M91 462c7-5 14-5 20 0m26 0c6-5 13-5 19 0m-40 24c8 5 17 5 25 0" stroke="#30263C" strokeWidth="3" strokeLinecap="round" />
          <path d="M96 477c5-5 10-8 15-8m26 0c6 0 11 3 15 8" stroke="#30263C" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      </g>

      <g transform="rotate(3 391 447)">
        <path d="M303 367c29-30 110-30 143 4 28 29 25 106 5 146-19 38-111 48-150 20-38-28-30-137 2-170Z" fill="#E49C7D" stroke="#30263C" strokeWidth="5" />
        <path d="M291 489c35-49 123-51 177-3v91H291v-88Z" fill="#F0C95C" />
        <path d="M317 576c7-55 31-82 70-82 38 0 61 28 67 82H317Z" fill="#60478B" />
        <path d="M346 448c-5-33 12-56 41-56 31 0 48 23 44 55l-4 31c-3 24-22 41-45 39-24-1-39-19-40-44l4-25Z" fill="#D59775" />
        <path d="M338 450c-3-44 14-73 45-74 19-23 54-12 59 16 9 25 1 48-8 61l-12-33c-20 8-45 8-69 3l-8 34-7-7Z" fill="#3B302C" />
        <path d="M351 460c8-6 15-6 22 0m31 0c7-6 14-6 21 0m-44 28c9 6 19 6 28 0" stroke="#30263C" strokeWidth="3.5" strokeLinecap="round" />
      </g>

      <g transform="rotate(5 88 313)">
        <path d="M49 286c24-18 69-12 79 9 6 12 1 23-12 30l-2 19-16-13c-24 4-48-3-54-17-4-9-1-21 5-28Z" fill="#FFF8E8" stroke="#30263C" strokeWidth="3" />
        <text x="64" y="316" className="art-greeting">안녕!</text>
      </g>
      <g transform="rotate(-5 271 86)">
        <path d="M232 52c27-18 73-10 82 12 5 12-2 25-16 30l-3 18-15-13c-24 3-49-5-53-20-3-10-1-20 5-27Z" fill="#FFF8E8" stroke="#30263C" strokeWidth="3" />
        <text x="249" y="82" className="art-greeting">Salut!</text>
      </g>
      <g transform="rotate(5 244 338)">
        <path d="M208 311c23-16 63-8 72 12 5 11 0 23-12 29l-2 17-15-12c-22 2-43-6-48-20-3-9-1-19 5-26Z" fill="#FFF8E8" stroke="#30263C" strokeWidth="3" />
        <text x="222" y="340" className="art-greeting">Hello!</text>
      </g>

      <path d="m256 338 4 11 12 3-10 6 3 12-9-7-10 6 4-11-9-8 11-1 4-11Z" fill="#F3C75B" stroke="#30263C" strokeWidth="2" strokeLinejoin="round" />
      <path d="M228 400c7-11 17-14 25-10m-26 18c7-7 14-9 22-6" stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
      <circle cx="272" cy="132" r="4" fill="#7C3AED" />
      <circle cx="278" cy="146" r="2.5" fill="#7C3AED" />
    </svg>
  )
}
