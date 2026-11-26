import React from 'react';

// 1. Car Phone Holder
export const PhoneHolderImage: React.FC<{ size?: number }> = ({
  size = 110,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="80"
      cy="142"
      rx="42"
      ry="10"
      fill="rgba(0,0,0,0.12)"
      filter="blur(4px)"
    />
    {/* Base & Neck */}
    <rect x="70" y="105" width="20" height="28" rx="4" fill="url(#baseGrad)" />
    <path d="M55 130 H105 L96 142 H64 Z" fill="#2d3748" />
    <circle
      cx="80"
      cy="100"
      r="14"
      fill="#1a202c"
      stroke="#4a5568"
      strokeWidth="2"
    />
    {/* Phone Cradle Body */}
    <rect
      x="52"
      y="24"
      width="56"
      height="88"
      rx="12"
      fill="url(#phoneHolderBody)"
      stroke="#4a5568"
      strokeWidth="1.5"
    />
    {/* Screen Reflection / Pad */}
    <rect x="57" y="29" width="46" height="78" rx="8" fill="url(#screenGrad)" />
    <path d="M57 29 L103 75 V29 Z" fill="rgba(255,255,255,0.06)" />
    {/* Side Grip Arms */}
    <path
      d="M44 52 C44 48 48 46 52 46 V72 C48 72 44 70 44 66 Z"
      fill="#2d3748"
      stroke="#718096"
      strokeWidth="1"
    />
    <path
      d="M43 50 C40 50 38 53 38 58 V60 C38 65 40 68 43 68 Z"
      fill="#e2e8f0"
      opacity="0.8"
    />
    <path
      d="M116 52 C116 48 112 46 108 46 V72 C112 72 116 70 116 66 Z"
      fill="#2d3748"
      stroke="#718096"
      strokeWidth="1"
    />
    <path
      d="M117 50 C120 50 122 53 122 58 V60 C122 65 120 68 117 68 Z"
      fill="#e2e8f0"
      opacity="0.8"
    />
    {/* Bottom Feet */}
    <rect x="62" y="108" width="10" height="10" rx="3" fill="#4a5568" />
    <rect x="88" y="108" width="10" height="10" rx="3" fill="#4a5568" />
    {/* Cable Clip */}
    <circle cx="80" cy="68" r="6" fill="#0f172a" />
    <defs>
      <linearGradient
        id="phoneHolderBody"
        x1="52"
        y1="24"
        x2="108"
        y2="112"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#2d3748" />
        <stop offset="1" stopColor="#1a202c" />
      </linearGradient>
      <linearGradient
        id="baseGrad"
        x1="70"
        y1="105"
        x2="90"
        y2="133"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#4a5568" />
        <stop offset="1" stopColor="#1a202c" />
      </linearGradient>
      <linearGradient
        id="screenGrad"
        x1="57"
        y1="29"
        x2="103"
        y2="107"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#0f172a" />
        <stop offset="1" stopColor="#1e293b" />
      </linearGradient>
    </defs>
  </svg>
);

// 2. Car Charger
export const CarChargerImage: React.FC<{ size?: number }> = ({
  size = 110,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="80"
      cy="138"
      rx="36"
      ry="8"
      fill="rgba(0,0,0,0.12)"
      filter="blur(4px)"
    />
    {/* Body Cone & Cylinder */}
    <path
      d="M60 45 L68 110 C69 116 74 122 80 122 C86 122 91 116 92 110 L100 45 Z"
      fill="url(#chargerBody)"
    />
    {/* Bottom Tip / Pin */}
    <path
      d="M76 122 H84 V132 C84 134 82 136 80 136 C78 136 76 134 76 132 Z"
      fill="url(#silverGrad)"
    />
    {/* Side Spring Contacts */}
    <path d="M57 78 C52 82 52 90 58 94 Z" fill="url(#silverGrad)" />
    <path d="M103 78 C108 82 108 90 102 94 Z" fill="url(#silverGrad)" />
    {/* Metallic Ribbed Ring */}
    <ellipse
      cx="80"
      cy="45"
      rx="22"
      ry="10"
      fill="url(#silverGrad)"
      stroke="#64748b"
      strokeWidth="1"
    />
    {/* Top Rim */}
    <ellipse cx="80" cy="42" rx="20" ry="9" fill="#0f172a" />
    {/* Glowing Blue LED Ring */}
    <ellipse
      cx="80"
      cy="42"
      rx="17"
      ry="7.5"
      fill="none"
      stroke="#38bdf8"
      strokeWidth="2.5"
      filter="drop-shadow(0 0 4px #0284c7)"
    />
    {/* USB Ports */}
    <rect x="73" y="38" width="14" height="4" rx="1.5" fill="#38bdf8" />
    <rect x="74" y="44" width="12" height="3" rx="1" fill="#38bdf8" />
    <defs>
      <linearGradient
        id="chargerBody"
        x1="60"
        y1="45"
        x2="100"
        y2="122"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#1e293b" />
        <stop offset="0.5" stopColor="#0f172a" />
        <stop offset="1" stopColor="#020617" />
      </linearGradient>
      <linearGradient id="silverGrad" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#f1f5f9" />
        <stop offset="0.5" stopColor="#94a3b8" />
        <stop offset="1" stopColor="#475569" />
      </linearGradient>
    </defs>
  </svg>
);

// 3. Steering Wheel Cover
export const SteeringCoverImage: React.FC<{ size?: number }> = ({
  size = 110,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="80"
      cy="140"
      rx="46"
      ry="8"
      fill="rgba(0,0,0,0.12)"
      filter="blur(4px)"
    />
    {/* Outer Wheel Ring */}
    <circle
      cx="80"
      cy="78"
      r="54"
      fill="none"
      stroke="url(#leatherGrad)"
      strokeWidth="16"
    />
    {/* Red Sport Racing Grip Accents */}
    <path
      d="M42 42 A 54 54 0 0 1 60 28"
      fill="none"
      stroke="#ef4444"
      strokeWidth="16.5"
      strokeLinecap="round"
    />
    <path
      d="M100 28 A 54 54 0 0 1 118 42"
      fill="none"
      stroke="#ef4444"
      strokeWidth="16.5"
      strokeLinecap="round"
    />
    <path
      d="M30 70 A 54 54 0 0 1 30 86"
      fill="none"
      stroke="#ef4444"
      strokeWidth="16.5"
    />
    <path
      d="M130 70 A 54 54 0 0 1 130 86"
      fill="none"
      stroke="#ef4444"
      strokeWidth="16.5"
    />
    {/* Center 12 O'Clock Red Racing Stripe */}
    <rect x="77" y="24" width="6" height="16" fill="#ef4444" rx="2" />
    {/* Inner Spokes */}
    <circle
      cx="80"
      cy="78"
      r="22"
      fill="#1e293b"
      stroke="#334155"
      strokeWidth="2"
    />
    <path
      d="M60 78 H28"
      stroke="#334155"
      strokeWidth="8"
      strokeLinecap="round"
    />
    <path
      d="M100 78 H132"
      stroke="#334155"
      strokeWidth="8"
      strokeLinecap="round"
    />
    <path
      d="M80 98 V130"
      stroke="#334155"
      strokeWidth="8"
      strokeLinecap="round"
    />
    {/* Center Horn Cap Emblem */}
    <circle cx="80" cy="78" r="14" fill="#0f172a" />
    <path d="M74 78 L80 73 L86 78 L80 83 Z" fill="#38bdf8" />
    <defs>
      <linearGradient
        id="leatherGrad"
        x1="30"
        y1="30"
        x2="130"
        y2="130"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#334155" />
        <stop offset="0.5" stopColor="#0f172a" />
        <stop offset="1" stopColor="#1e293b" />
      </linearGradient>
    </defs>
  </svg>
);

// 4. LED Headlight Bulb
export const LedBulbImage: React.FC<{ size?: number }> = ({ size = 110 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="80"
      cy="140"
      rx="36"
      ry="8"
      fill="rgba(0,0,0,0.12)"
      filter="blur(4px)"
    />
    {/* Bottom Fan & Heat Sink */}
    <rect x="62" y="98" width="36" height="34" rx="6" fill="url(#metalDark)" />
    <line x1="62" y1="106" x2="98" y2="106" stroke="#475569" strokeWidth="2" />
    <line x1="62" y1="114" x2="98" y2="114" stroke="#475569" strokeWidth="2" />
    <line x1="62" y1="122" x2="98" y2="122" stroke="#475569" strokeWidth="2" />
    {/* Collar Ring with red silicone ring */}
    <rect x="56" y="90" width="48" height="8" rx="2" fill="url(#brassGrad)" />
    <rect x="58" y="96" width="44" height="3" fill="#ef4444" />
    {/* Stalk / Pillar */}
    <rect
      x="73"
      y="34"
      width="14"
      height="56"
      rx="2"
      fill="url(#metalDark)"
      stroke="#64748b"
      strokeWidth="1"
    />
    {/* Dual CSP Yellow Chips */}
    <rect
      x="76"
      y="44"
      width="8"
      height="12"
      rx="1.5"
      fill="#facc15"
      stroke="#ca8a04"
      strokeWidth="1"
      filter="drop-shadow(0 0 6px #fde047)"
    />
    <rect
      x="76"
      y="62"
      width="8"
      height="12"
      rx="1.5"
      fill="#facc15"
      stroke="#ca8a04"
      strokeWidth="1"
      filter="drop-shadow(0 0 6px #fde047)"
    />
    {/* Top Tip */}
    <path d="M72 34 L80 24 L88 34 Z" fill="url(#brassGrad)" />
    <defs>
      <linearGradient id="metalDark" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#334155" />
        <stop offset="0.5" stopColor="#1e293b" />
        <stop offset="1" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="brassGrad" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#fef08a" />
        <stop offset="0.5" stopColor="#eab308" />
        <stop offset="1" stopColor="#a16207" />
      </linearGradient>
    </defs>
  </svg>
);

// 5. Car Perfume
export const CarPerfumeImage: React.FC<{ size?: number }> = ({
  size = 110,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="80"
      cy="140"
      rx="38"
      ry="8"
      fill="rgba(0,0,0,0.14)"
      filter="blur(4px)"
    />
    {/* Gold Cap */}
    <rect
      x="66"
      y="28"
      width="28"
      height="26"
      rx="4"
      fill="url(#goldCap)"
      stroke="#ca8a04"
      strokeWidth="1"
    />
    <rect x="70" y="50" width="20" height="6" fill="#854d0e" />
    {/* Glass Bottle Body */}
    <rect
      x="48"
      y="56"
      width="64"
      height="74"
      rx="14"
      fill="url(#perfumeLiquid)"
      stroke="#b45309"
      strokeWidth="1.5"
    />
    {/* Inner Ambient Glow & Liquid Fill */}
    <rect
      x="52"
      y="60"
      width="56"
      height="66"
      rx="10"
      fill="url(#liquidInner)"
    />
    {/* Glass Gloss Refraction */}
    <path
      d="M54 62 C54 62 68 85 68 120"
      stroke="rgba(255,255,255,0.4)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Label */}
    <rect
      x="62"
      y="78"
      width="36"
      height="26"
      rx="3"
      fill="#0f172a"
      stroke="#ca8a04"
      strokeWidth="1"
    />
    <text
      x="80"
      y="90"
      fill="#fef08a"
      fontSize="7"
      fontWeight="bold"
      textAnchor="middle"
      fontFamily="sans-serif"
    >
      CAR FRESH
    </text>
    <text
      x="80"
      y="98"
      fill="#e2e8f0"
      fontSize="5"
      textAnchor="middle"
      fontFamily="sans-serif"
    >
      ORGANIC GEL
    </text>
    <defs>
      <linearGradient
        id="goldCap"
        x1="66"
        y1="28"
        x2="94"
        y2="54"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#fef08a" />
        <stop offset="0.4" stopColor="#eab308" />
        <stop offset="1" stopColor="#854d0e" />
      </linearGradient>
      <linearGradient
        id="perfumeLiquid"
        x1="48"
        y1="56"
        x2="112"
        y2="130"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#d97706" />
        <stop offset="0.6" stopColor="#b45309" />
        <stop offset="1" stopColor="#78350f" />
      </linearGradient>
      <linearGradient
        id="liquidInner"
        x1="52"
        y1="60"
        x2="108"
        y2="126"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#f59e0b" stopOpacity="0.8" />
        <stop offset="1" stopColor="#92400e" stopOpacity="0.95" />
      </linearGradient>
    </defs>
  </svg>
);

// 6. Floor Mat
export const FloorMatImage: React.FC<{ size?: number }> = ({ size = 110 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="80"
      cy="142"
      rx="50"
      ry="10"
      fill="rgba(0,0,0,0.12)"
      filter="blur(4px)"
    />
    {/* Main Front Mat */}
    <path
      d="M48 38 C60 35 100 35 112 38 C120 40 126 55 126 70 L122 126 C121 133 115 138 108 138 H52 C45 138 39 133 38 126 L34 70 C34 55 40 40 48 38 Z"
      fill="#1e293b"
      stroke="#475569"
      strokeWidth="2"
    />
    {/* 7D Diamond Stitched Texture */}
    <path
      d="M50 55 L80 85 L110 55 M50 75 L80 105 L110 75 M50 95 L80 125 L110 95"
      stroke="#334155"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Heavy-duty Heel Pad */}
    <rect
      x="60"
      y="80"
      width="40"
      height="28"
      rx="4"
      fill="#0f172a"
      stroke="#64748b"
      strokeWidth="1.5"
    />
    <line x1="66" y1="86" x2="94" y2="86" stroke="#475569" strokeWidth="2" />
    <line x1="66" y1="92" x2="94" y2="92" stroke="#475569" strokeWidth="2" />
    <line x1="66" y1="98" x2="94" y2="98" stroke="#475569" strokeWidth="2" />
    <line x1="66" y1="104" x2="94" y2="104" stroke="#475569" strokeWidth="2" />
  </svg>
);

// 7. Dash Cam
export const DashCamImage: React.FC<{ size?: number }> = ({ size = 110 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="80"
      cy="140"
      rx="40"
      ry="8"
      fill="rgba(0,0,0,0.14)"
      filter="blur(4px)"
    />
    {/* Windshield Suction Mount */}
    <ellipse cx="80" cy="28" rx="20" ry="6" fill="#334155" />
    <rect x="76" y="28" width="8" height="20" rx="2" fill="#1e293b" />
    <circle cx="80" cy="46" r="6" fill="#475569" />
    {/* Camera Main Body */}
    <rect
      x="44"
      y="52"
      width="72"
      height="64"
      rx="10"
      fill="url(#dashCamGrad)"
      stroke="#475569"
      strokeWidth="1.5"
    />
    {/* Lens Barrel */}
    <circle
      cx="80"
      cy="84"
      r="24"
      fill="#0f172a"
      stroke="#64748b"
      strokeWidth="2"
    />
    <circle cx="80" cy="84" r="18" fill="url(#lensAperture)" />
    <circle cx="80" cy="84" r="10" fill="#020617" />
    {/* Lens Blue Flare Refraction */}
    <circle
      cx="76"
      cy="80"
      r="4"
      fill="#38bdf8"
      opacity="0.6"
      filter="blur(1px)"
    />
    {/* Top Indicator LED */}
    <circle
      cx="56"
      cy="62"
      r="3"
      fill="#ef4444"
      filter="drop-shadow(0 0 3px #ef4444)"
    />
    <defs>
      <linearGradient
        id="dashCamGrad"
        x1="44"
        y1="52"
        x2="116"
        y2="116"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#334155" />
        <stop offset="0.6" stopColor="#1e293b" />
        <stop offset="1" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="lensAperture" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#1e293b" />
        <stop offset="1" stopColor="#0369a1" />
      </linearGradient>
    </defs>
  </svg>
);

// 8. Seat Cover
export const SeatCoverImage: React.FC<{ size?: number }> = ({ size = 110 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="80"
      cy="142"
      rx="42"
      ry="8"
      fill="rgba(0,0,0,0.12)"
      filter="blur(4px)"
    />
    {/* Headrest */}
    <rect
      x="64"
      y="24"
      width="32"
      height="20"
      rx="8"
      fill="#1e293b"
      stroke="#334155"
      strokeWidth="1.5"
    />
    <rect x="74" y="44" width="12" height="6" fill="#64748b" />
    {/* Backrest Bucket Cushion */}
    <path
      d="M50 50 C50 50 58 48 80 48 C102 48 110 50 110 50 C116 52 120 70 120 86 C120 98 114 108 110 112 H50 C46 108 40 98 40 86 C40 70 44 52 50 50 Z"
      fill="#0f172a"
      stroke="#334155"
      strokeWidth="2"
    />
    {/* Red Contrast Sport Bolsters */}
    <path
      d="M46 54 C46 70 44 86 52 108"
      stroke="#ef4444"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <path
      d="M114 54 C114 70 116 86 108 108"
      stroke="#ef4444"
      strokeWidth="4"
      strokeLinecap="round"
    />
    {/* Center Ribbed Insert */}
    <rect x="60" y="58" width="40" height="48" rx="6" fill="#1e293b" />
    <line x1="64" y1="68" x2="96" y2="68" stroke="#ef4444" strokeWidth="1.5" />
    <line x1="64" y1="78" x2="96" y2="78" stroke="#ef4444" strokeWidth="1.5" />
    <line x1="64" y1="88" x2="96" y2="88" stroke="#ef4444" strokeWidth="1.5" />
    <line x1="64" y1="98" x2="96" y2="98" stroke="#ef4444" strokeWidth="1.5" />
    {/* Seat Base Cushion */}
    <path
      d="M42 112 H118 L124 136 C124 140 118 142 112 142 H48 C42 142 36 140 36 136 Z"
      fill="#1e293b"
      stroke="#334155"
      strokeWidth="2"
    />
    <path d="M38 126 H122" stroke="#ef4444" strokeWidth="2" />
  </svg>
);

// Helper function to resolve product image component
export const getProductVisual = (
  name: string,
  category: string,
  size = 110,
) => {
  const n = name.toLowerCase();
  if (n.includes('phone') || n.includes('holder') || n.includes('mount')) {
    return <PhoneHolderImage size={size} />;
  }
  if (n.includes('charger') || n.includes('usb') || n.includes('adapter')) {
    return <CarChargerImage size={size} />;
  }
  if (n.includes('steering') || n.includes('wheel')) {
    return <SteeringCoverImage size={size} />;
  }
  if (
    n.includes('led') ||
    n.includes('bulb') ||
    n.includes('light') ||
    n.includes('headlight')
  ) {
    return <LedBulbImage size={size} />;
  }
  if (
    n.includes('perfume') ||
    n.includes('freshener') ||
    n.includes('aroma') ||
    n.includes('scent')
  ) {
    return <CarPerfumeImage size={size} />;
  }
  if (n.includes('mat') || n.includes('floor')) {
    return <FloorMatImage size={size} />;
  }
  if (
    n.includes('dash') ||
    n.includes('cam') ||
    n.includes('camera') ||
    n.includes('sensor')
  ) {
    return <DashCamImage size={size} />;
  }
  if (n.includes('seat') || n.includes('cover') || n.includes('cushion')) {
    return <SeatCoverImage size={size} />;
  }

  // Fallbacks by category
  if (category.toLowerCase() === 'electronics')
    return <CarChargerImage size={size} />;
  if (category.toLowerCase() === 'lighting')
    return <LedBulbImage size={size} />;
  if (category.toLowerCase() === 'safety') return <DashCamImage size={size} />;
  return <SteeringCoverImage size={size} />;
};
