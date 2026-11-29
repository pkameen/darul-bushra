const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);

// 1. Atomic Habits
const atomicHabitsSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 440" width="300" height="440">
  <defs>
    <radialGradient id="dotGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#333" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#999" stop-opacity="0.3" />
    </radialGradient>
  </defs>
  <rect width="300" height="440" rx="4" fill="#FDFBF7" />
  <rect x="0" y="0" width="12" height="440" fill="rgba(0,0,0,0.06)" />
  <line x1="12" y1="0" x2="12" y2="440" stroke="rgba(0,0,0,0.08)" stroke-width="1" />
  
  <text x="150" y="46" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="7.5" font-weight="700" letter-spacing="1.5" fill="#666" text-anchor="middle">THE INTERNATIONAL BESTSELLER</text>
  
  <text x="150" y="78" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11" font-weight="600" fill="#222" text-anchor="middle">Tiny Changes,</text>
  <text x="150" y="93" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11" font-weight="600" fill="#222" text-anchor="middle">Remarkable Results</text>
  
  <!-- Dot matrix halo pattern behind title -->
  <g opacity="0.35">
    <circle cx="80" cy="140" r="1.5" fill="#444"/><circle cx="100" cy="135" r="1.2" fill="#444"/><circle cx="120" cy="138" r="1.8" fill="#444"/>
    <circle cx="140" cy="133" r="1.4" fill="#444"/><circle cx="160" cy="136" r="1.6" fill="#444"/><circle cx="180" cy="134" r="1.3" fill="#444"/>
    <circle cx="200" cy="139" r="1.7" fill="#444"/><circle cx="220" cy="142" r="1.5" fill="#444"/>
    <circle cx="70" cy="160" r="1.6" fill="#444"/><circle cx="95" cy="158" r="1.4" fill="#444"/><circle cx="125" cy="162" r="1.9" fill="#444"/>
    <circle cx="175" cy="161" r="1.7" fill="#444"/><circle cx="205" cy="159" r="1.5" fill="#444"/><circle cx="230" cy="163" r="1.3" fill="#444"/>
    <circle cx="75" cy="200" r="1.5" fill="#444"/><circle cx="105" cy="198" r="1.7" fill="#444"/><circle cx="195" cy="197" r="1.8" fill="#444"/>
    <circle cx="225" cy="202" r="1.4" fill="#444"/>
  </g>
  
  <text x="150" y="165" font-family="'Playfair Display', Georgia, serif" font-size="44" font-weight="700" fill="#3A3835" text-anchor="middle" letter-spacing="-1">Atomic</text>
  <text x="150" y="212" font-family="'Playfair Display', Georgia, serif" font-size="44" font-weight="700" fill="#3A3835" text-anchor="middle" letter-spacing="-1">Habits</text>
  
  <text x="150" y="246" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" fill="#666" text-anchor="middle">An Easy &amp; Proven Way to Build Good Habits</text>
  <text x="150" y="258" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" fill="#666" text-anchor="middle">&amp; Break Bad Ones</text>
  
  <!-- Orange sticker badge -->
  <circle cx="150" cy="305" r="24" fill="#E85D04" />
  <circle cx="150" cy="305" r="22.5" fill="none" stroke="#FFA26B" stroke-width="0.8" stroke-dasharray="2,2" />
  <text x="150" y="299" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="6.5" font-weight="700" fill="#FFF" text-anchor="middle">OVER</text>
  <text x="150" y="309" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="9" font-weight="800" fill="#FFF" text-anchor="middle">15 MILLION</text>
  <text x="150" y="318" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="6.5" font-weight="700" fill="#FFF" text-anchor="middle">COPIES SOLD</text>
  
  <text x="150" y="380" font-family="'Playfair Display', Georgia, serif" font-size="21" font-weight="700" fill="#222" letter-spacing="1" text-anchor="middle">James Clear</text>
</svg>`;

// 2. IKIGAI
const ikigaiSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 440" width="300" height="440">
  <defs>
    <linearGradient id="ikigaiBg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#D1E8F2" />
      <stop offset="60%" stop-color="#C5DFEC" />
      <stop offset="100%" stop-color="#B7D3E2" />
    </linearGradient>
  </defs>
  <rect width="300" height="440" rx="4" fill="url(#ikigaiBg)" />
  <rect x="0" y="0" width="12" height="440" fill="rgba(0,0,0,0.06)" />
  <line x1="12" y1="0" x2="12" y2="440" stroke="rgba(0,0,0,0.06)" stroke-width="1" />
  
  <text x="150" y="55" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8" font-weight="600" letter-spacing="2.5" fill="#3D5A73" text-anchor="middle">THE INTERNATIONAL BESTSELLER</text>
  
  <!-- Japanese branch illustration -->
  <g stroke="#1F364D" fill="none" stroke-linecap="round">
    <path d="M 40 160 Q 90 140 140 148 T 260 135" stroke-width="2.5" />
    <path d="M 110 145 Q 130 125 155 120" stroke-width="1.8" />
    <path d="M 170 146 Q 195 130 220 128" stroke-width="1.6" />
    <path d="M 75 155 Q 85 170 95 175" stroke-width="1.5" />
    <path d="M 190 144 Q 200 160 215 168" stroke-width="1.4" />
  </g>
  <!-- Blossom petals -->
  <g fill="#FFFFFF" stroke="#87B0C7" stroke-width="0.8">
    <circle cx="100" cy="125" r="4.5" />
    <circle cx="130" cy="115" r="4" />
    <circle cx="155" cy="118" r="5" />
    <circle cx="185" cy="122" r="4.5" />
    <circle cx="215" cy="125" r="4" />
    <circle cx="240" cy="130" r="3.5" />
    <circle cx="85" cy="172" r="4" />
    <circle cx="115" cy="148" r="3.5" />
    <circle cx="170" cy="155" r="4" />
    <circle cx="205" cy="165" r="4.2" />
  </g>
  <g fill="#1F364D">
    <circle cx="100" cy="125" r="1.5" />
    <circle cx="155" cy="118" r="1.5" />
    <circle cx="185" cy="122" r="1.5" />
    <circle cx="205" cy="165" r="1.5" />
  </g>
  
  <text x="150" y="240" font-family="'Playfair Display', Georgia, serif" font-size="34" font-weight="700" letter-spacing="9" fill="#1C3854" text-anchor="middle">IKIGAI</text>
  
  <text x="150" y="280" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11" font-weight="600" fill="#2A4B6B" text-anchor="middle">The Japanese Secret</text>
  <text x="150" y="297" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11" font-weight="600" fill="#2A4B6B" text-anchor="middle">to a Long and Happy Life</text>
  
  <line x1="120" y1="330" x2="180" y2="330" stroke="#89AABF" stroke-width="1" />
  
  <text x="150" y="360" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" font-weight="600" letter-spacing="1" fill="#3D5A73" text-anchor="middle">HÉCTOR GARCÍA</text>
  <text x="150" y="374" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" font-weight="600" letter-spacing="1" fill="#3D5A73" text-anchor="middle">AND FRANCESC MIRALLES</text>
</svg>`;

// 3. The Almanack of Naval Ravikant
const navalSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 440" width="300" height="440">
  <rect width="300" height="440" rx="4" fill="#F8F6F0" />
  <rect x="0" y="0" width="12" height="440" fill="rgba(0,0,0,0.06)" />
  <line x1="12" y1="0" x2="12" y2="440" stroke="rgba(0,0,0,0.06)" stroke-width="1" />
  
  <!-- Left accent bar -->
  <line x1="50" y1="110" x2="50" y2="280" stroke="#1A1A1A" stroke-width="2.5" />
  
  <text x="65" y="145" font-family="'Playfair Display', Georgia, serif" font-size="15" font-weight="700" letter-spacing="3" fill="#1A1A1A">THE</text>
  <text x="65" y="180" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="700" letter-spacing="4" fill="#1A1A1A">ALMANACK</text>
  <text x="65" y="210" font-family="'Playfair Display', Georgia, serif" font-size="15" font-weight="700" letter-spacing="3" fill="#1A1A1A">OF</text>
  <text x="65" y="245" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="700" letter-spacing="4" fill="#1A1A1A">NAVAL</text>
  <text x="65" y="280" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="700" letter-spacing="4" fill="#1A1A1A">RAVIKANT</text>
  
  <text x="65" y="325" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="9.5" fill="#666">A Guide to Wealth and Happiness</text>
  
  <rect x="65" y="365" width="170" height="26" fill="none" stroke="#D1CDC2" stroke-width="0.8" />
  <text x="150" y="381" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" font-weight="600" letter-spacing="1" fill="#444" text-anchor="middle">ERIC JORGENSON</text>
</svg>`;

// 4. Emotional Intelligence
const emotionalIntelligenceSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 340" width="240" height="340">
  <defs>
    <radialGradient id="glowHeart" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF416C" />
      <stop offset="70%" stop-color="#8A0829" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="240" height="340" rx="3" fill="#FFFFFF" />
  <rect x="0" y="160" width="240" height="180" fill="#0E0E12" />
  <rect x="0" y="0" width="8" height="340" fill="rgba(0,0,0,0.06)" />
  
  <text x="120" y="32" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="6.5" font-weight="700" letter-spacing="1.5" fill="#999" text-anchor="middle">THE GROUNDBREAKING BESTSELLER</text>
  <text x="120" y="55" font-family="'Playfair Display', Georgia, serif" font-size="14" font-weight="700" letter-spacing="2" fill="#1A1A1A" text-anchor="middle">DANIEL GOLEMAN</text>
  
  <text x="120" y="90" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="700" fill="#111" text-anchor="middle">Emotional</text>
  <text x="120" y="114" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="700" fill="#111" text-anchor="middle">Intelligence</text>
  
  <text x="120" y="136" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8" fill="#555" text-anchor="middle">Why it can matter</text>
  <text x="120" y="148" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8" font-weight="600" fill="#222" text-anchor="middle">more than IQ</text>
  
  <!-- Glowing head silhouette on bottom dark area -->
  <circle cx="120" cy="245" r="40" fill="url(#glowHeart)" opacity="0.8" />
  <path d="M 120 220 C 105 200 85 220 120 255 C 155 220 135 200 120 220 Z" fill="#E63946" opacity="0.9" />
  <circle cx="120" cy="235" r="14" fill="#FFB703" opacity="0.6" />
</svg>`;

// 5. How to Talk to Anyone
const howToTalkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 340" width="240" height="340">
  <rect width="240" height="340" rx="3" fill="#F8CD25" />
  <rect x="0" y="0" width="8" height="340" fill="rgba(0,0,0,0.06)" />
  
  <text x="120" y="36" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="3" fill="#1A4A5A" text-anchor="middle">LEIL LOWNDES</text>
  
  <text x="120" y="92" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="34" font-weight="900" fill="#0E5C77" text-anchor="middle">HOW TO</text>
  <text x="120" y="134" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="34" font-weight="900" fill="#0E5C77" text-anchor="middle">TALK TO</text>
  <text x="120" y="176" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="34" font-weight="900" fill="#0E5C77" text-anchor="middle">ANYONE</text>
  
  <g transform="translate(25, 215)">
    <text x="15" y="52" font-family="'Playfair Display', Georgia, serif" font-size="56" font-weight="900" fill="#C92A2A">92</text>
    <text x="82" y="28" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="10.5" font-weight="800" fill="#111">Little</text>
    <text x="82" y="42" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="10.5" font-weight="800" fill="#111">Tricks</text>
    <text x="15" y="78" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" font-weight="700" fill="#1A4A5A">for Big Success in</text>
    <text x="15" y="92" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" font-weight="700" fill="#1A4A5A">Relationships</text>
  </g>
</svg>`;

// 6. Who Moved My Cheese?
const whoMovedCheeseSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 340" width="240" height="340">
  <rect width="240" height="340" rx="3" fill="#FFFFFF" />
  <rect x="0" y="0" width="240" height="24" fill="#C81D25" />
  <text x="120" y="16" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="7.5" font-weight="700" letter-spacing="1" fill="#FFFFFF" text-anchor="middle">THE #1 BESTSELLER WORLDWIDE</text>
  
  <rect x="0" y="0" width="8" height="340" fill="rgba(0,0,0,0.06)" />
  
  <text x="120" y="72" font-family="'Playfair Display', Georgia, serif" font-size="30" font-weight="900" fill="#C81D25" text-anchor="middle">Who</text>
  <text x="120" y="106" font-family="'Playfair Display', Georgia, serif" font-size="30" font-weight="900" fill="#C81D25" text-anchor="middle">Moved</text>
  <text x="120" y="140" font-family="'Playfair Display', Georgia, serif" font-size="30" font-weight="900" fill="#C81D25" text-anchor="middle">My</text>
  <text x="120" y="184" font-family="'Playfair Display', Georgia, serif" font-size="32" font-weight="900" fill="#C81D25" text-anchor="middle">Cheese?</text>
  
  <!-- Cheese wedge icon in center -->
  <g transform="translate(120, 152)">
    <circle cx="0" cy="0" r="18" fill="#F4A261" />
    <path d="M -12 6 L 12 6 L 0 -12 Z" fill="#E76F51" />
    <circle cx="-4" cy="2" r="2.5" fill="#FFF" opacity="0.8" />
    <circle cx="4" cy="-1" r="1.8" fill="#FFF" opacity="0.8" />
    <circle cx="1" cy="5" r="1.5" fill="#FFF" opacity="0.8" />
  </g>
  
  <!-- Red emblem -->
  <circle cx="195" cy="210" r="15" fill="#C81D25" />
  <text x="195" y="213" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="7" font-weight="700" fill="#FFF" text-anchor="middle">28 MIL</text>
  
  <text x="120" y="295" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="9" font-weight="700" letter-spacing="2" fill="#333" text-anchor="middle">DR SPENCER JOHNSON</text>
</svg>`;

// 7. The Psychology of Money
const psychologyOfMoneySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 340" width="240" height="340">
  <rect width="240" height="340" rx="3" fill="#FDFBF7" />
  <rect x="0" y="0" width="8" height="340" fill="rgba(0,0,0,0.06)" />
  
  <text x="120" y="44" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8" font-style="italic" fill="#555" text-anchor="middle">the</text>
  <text x="120" y="70" font-family="'Playfair Display', Georgia, serif" font-size="21" font-weight="700" fill="#1C2833" text-anchor="middle">Psychology</text>
  <text x="120" y="88" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="9" font-style="italic" fill="#555" text-anchor="middle">of</text>
  <text x="120" y="116" font-family="'Playfair Display', Georgia, serif" font-size="28" font-weight="700" fill="#1C2833" text-anchor="middle">Money</text>
  
  <!-- Intricate spherical engraving -->
  <g transform="translate(120, 190)" stroke="#2C3E50" fill="none" opacity="0.85">
    <circle cx="0" cy="0" r="42" stroke-width="1.2" />
    <ellipse cx="0" cy="0" rx="42" ry="20" stroke-width="0.8" />
    <ellipse cx="0" cy="0" rx="42" ry="32" stroke-width="0.8" />
    <ellipse cx="0" cy="0" rx="20" ry="42" stroke-width="0.8" />
    <ellipse cx="0" cy="0" rx="32" ry="42" stroke-width="0.8" />
    <line x1="-42" y1="0" x2="42" y2="0" stroke-width="0.8" />
    <line x1="0" y1="-42" x2="0" y2="42" stroke-width="0.8" />
    <circle cx="0" cy="0" r="16" fill="#FDFBF7" stroke-width="1" />
    <path d="M -8 -8 L 8 8 M -8 8 L 8 -8" stroke-width="0.8" />
  </g>
  
  <text x="120" y="275" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.5" fill="#1C2833" text-anchor="middle">MORGAN HOUSEL</text>
  <line x1="60" y1="284" x2="180" y2="284" stroke="#D5CFBE" stroke-width="0.8" />
  <text x="120" y="296" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="5.5" font-weight="600" letter-spacing="1" fill="#777" text-anchor="middle">TIMELESS LESSONS ON WEALTH, GREED,</text>
  <text x="120" y="306" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="5.5" font-weight="600" letter-spacing="1" fill="#777" text-anchor="middle">AND HAPPINESS</text>
</svg>`;

// Author 1: James Clear
const jamesClearSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <clipPath id="circleClip1"><circle cx="50" cy="50" r="50" /></clipPath>
    <linearGradient id="bgGrad1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E2EDF8"/><stop offset="100%" stop-color="#BFD5EC"/></linearGradient>
  </defs>
  <g clip-path="url(#circleClip1)">
    <rect width="100" height="100" fill="url(#bgGrad1)" />
    <!-- Shoulders / shirt -->
    <path d="M 15 105 C 20 78 35 70 50 70 C 65 70 80 78 85 105 Z" fill="#205493" />
    <path d="M 42 70 L 50 82 L 58 70 Z" fill="#FFFFFF" />
    <!-- Head & neck -->
    <rect x="44" y="55" width="12" height="20" rx="4" fill="#E8B99A" />
    <ellipse cx="50" cy="44" rx="20" ry="24" fill="#F2C9AC" />
    <!-- Hair -->
    <path d="M 30 40 C 30 24 40 18 50 18 C 60 18 70 24 70 40 C 66 26 58 23 50 23 C 42 23 34 26 30 40 Z" fill="#4A3728" />
    <!-- Glasses -->
    <rect x="36" y="39" width="11" height="8" rx="2" fill="none" stroke="#222" stroke-width="1.8" />
    <rect x="53" y="39" width="11" height="8" rx="2" fill="none" stroke="#222" stroke-width="1.8" />
    <line x1="47" y1="43" x2="53" y2="43" stroke="#222" stroke-width="1.8" />
    <!-- Smile -->
    <path d="M 43 56 Q 50 62 57 56" fill="none" stroke="#A65842" stroke-width="1.8" stroke-linecap="round" />
  </g>
</svg>`;

// Author 2: Napoleon Hill
const nepoleonHillSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <clipPath id="circleClip2"><circle cx="50" cy="50" r="50" /></clipPath>
    <linearGradient id="bgGrad2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#EBE6DE"/><stop offset="100%" stop-color="#CFC9BE"/></linearGradient>
  </defs>
  <g clip-path="url(#circleClip2)">
    <rect width="100" height="100" fill="url(#bgGrad2)" />
    <!-- Suit -->
    <path d="M 12 105 C 18 75 32 68 50 68 C 68 68 82 75 88 105 Z" fill="#2B2B2B" />
    <polygon points="40,68 50,86 60,68" fill="#FFFFFF" />
    <polygon points="48,72 52,72 51,84 49,84" fill="#8B0000" />
    <!-- Head -->
    <rect x="44" y="55" width="12" height="18" rx="3" fill="#DFBA9D" />
    <ellipse cx="50" cy="42" rx="19" ry="23" fill="#E8C6AA" />
    <!-- Receding grey/white hair vintage style -->
    <path d="M 31 46 C 30 32 36 22 50 22 C 64 22 70 32 69 46 C 67 28 60 25 50 25 C 40 25 33 28 31 46 Z" fill="#666666" />
    <!-- Eyes/Brows -->
    <ellipse cx="42" cy="40" rx="2" ry="1.2" fill="#333" />
    <ellipse cx="58" cy="40" rx="2" ry="1.2" fill="#333" />
    <path d="M 38 35 Q 43 33 46 35" fill="none" stroke="#555" stroke-width="1.4" />
    <path d="M 54 35 Q 57 33 62 35" fill="none" stroke="#555" stroke-width="1.4" />
    <path d="M 44 54 Q 50 57 56 54" fill="none" stroke="#774533" stroke-width="1.6" stroke-linecap="round" />
  </g>
</svg>`;

// Author 3: Robert Kiyosaki
const robertKiyosakiSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <clipPath id="circleClip3"><circle cx="50" cy="50" r="50" /></clipPath>
    <linearGradient id="bgGrad3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#EAE5F0"/><stop offset="100%" stop-color="#CBC4D6"/></linearGradient>
  </defs>
  <g clip-path="url(#circleClip3)">
    <rect width="100" height="100" fill="url(#bgGrad3)" />
    <!-- Suit -->
    <path d="M 12 105 C 18 76 34 70 50 70 C 66 70 82 76 88 105 Z" fill="#1E1E28" />
    <polygon points="42,70 50,86 58,70" fill="#7928CA" />
    <!-- Head -->
    <rect x="43" y="55" width="14" height="18" rx="4" fill="#D9A983" />
    <ellipse cx="50" cy="44" rx="21" ry="24" fill="#E4BA97" />
    <!-- Dark hair -->
    <path d="M 30 42 C 29 26 38 20 50 20 C 62 20 71 26 70 42 C 67 25 58 22 50 22 C 42 22 33 25 30 42 Z" fill="#222" />
    <!-- Eyeglasses (signature Kiyosaki glasses) -->
    <rect x="36" y="38" width="11" height="9" rx="2.5" fill="none" stroke="#111" stroke-width="2" />
    <rect x="53" y="38" width="11" height="9" rx="2.5" fill="none" stroke="#111" stroke-width="2" />
    <line x1="47" y1="42" x2="53" y2="42" stroke="#111" stroke-width="2" />
    <!-- Big warm smile -->
    <path d="M 42 55 Q 50 63 58 55" fill="none" stroke="#873F28" stroke-width="2" stroke-linecap="round" />
  </g>
</svg>`;

// Author 4: Brian Tracy
const brianTracySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <clipPath id="circleClip4"><circle cx="50" cy="50" r="50" /></clipPath>
    <linearGradient id="bgGrad4" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E6ECF5"/><stop offset="100%" stop-color="#CAD5E5"/></linearGradient>
  </defs>
  <g clip-path="url(#circleClip4)">
    <rect width="100" height="100" fill="url(#bgGrad4)" />
    <!-- Suit -->
    <path d="M 12 105 C 18 75 32 68 50 68 C 68 68 82 75 88 105 Z" fill="#1C2E4A" />
    <polygon points="41,68 50,86 59,68" fill="#FFFFFF" />
    <polygon points="48,72 52,72 51,85 49,85" fill="#B32424" />
    <!-- Head -->
    <rect x="44" y="55" width="12" height="18" rx="3" fill="#E2BA9E" />
    <ellipse cx="50" cy="43" rx="19" ry="23" fill="#ECC9B0" />
    <!-- Silver hair -->
    <path d="M 31 44 C 30 26 38 20 50 20 C 62 20 70 26 69 44 C 66 26 58 22 50 22 C 42 22 34 26 31 44 Z" fill="#A8A8A8" />
    <ellipse cx="43" cy="40" rx="1.8" ry="1.2" fill="#222" />
    <ellipse cx="57" cy="40" rx="1.8" ry="1.2" fill="#222" />
    <path d="M 43 54 Q 50 59 57 54" fill="none" stroke="#9E4D36" stroke-width="1.8" stroke-linecap="round" />
  </g>
</svg>`;

// User Avatar Profile
const userAvatarSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <clipPath id="circleClipUser"><circle cx="50" cy="50" r="50" /></clipPath>
    <linearGradient id="userBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F5EFE6"/><stop offset="100%" stop-color="#E2D4C3"/></linearGradient>
  </defs>
  <g clip-path="url(#circleClipUser)">
    <rect width="100" height="100" fill="url(#userBg)" />
    <!-- Dress / shoulders -->
    <path d="M 10 105 C 18 78 35 72 50 72 C 65 72 82 78 90 105 Z" fill="#9C6644" />
    <!-- Neck -->
    <rect x="44" y="52" width="12" height="22" rx="4" fill="#E8B99A" />
    <!-- Head -->
    <ellipse cx="50" cy="44" rx="18" ry="22" fill="#F4CFB6" />
    <!-- Brown hair flowing -->
    <path d="M 28 44 C 26 68 34 82 34 82 C 34 82 38 52 42 42 C 46 32 58 32 62 42 C 66 52 66 82 66 82 C 66 82 74 68 72 44 C 70 24 60 18 50 18 C 40 18 30 24 28 44 Z" fill="#58311B" />
    <!-- Beret / Sunhat -->
    <ellipse cx="50" cy="22" rx="32" ry="10" fill="#3D2B1F" />
    <ellipse cx="50" cy="18" rx="20" ry="7" fill="#4E3627" />
    <!-- Smile -->
    <path d="M 44 54 Q 50 58 56 54" fill="none" stroke="#B05B42" stroke-width="1.8" stroke-linecap="round" />
  </g>
</svg>`;

const files = [
  ['atomic-habits.svg', atomicHabitsSvg],
  ['ikigai.svg', ikigaiSvg],
  ['almanack-naval.svg', navalSvg],
  ['emotional-intelligence.svg', emotionalIntelligenceSvg],
  ['how-to-talk-to-anyone.svg', howToTalkSvg],
  ['who-moved-my-cheese.svg', whoMovedCheeseSvg],
  ['psychology-of-money.svg', psychologyOfMoneySvg],
  ['james-clear.svg', jamesClearSvg],
  ['nepoleon-hill.svg', nepoleonHillSvg],
  ['robert-kiyosaki.svg', robertKiyosakiSvg],
  ['brian-tracy.svg', brianTracySvg],
  ['user-avatar.svg', userAvatarSvg],
];

files.forEach(([name, content]) => {
  fs.writeFileSync(path.join(dir, name), content.trim(), 'utf8');
  console.log('Created ' + name);
});
