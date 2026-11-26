import React from 'react';

// Silver Luxury Sports Sedan / Coupe for Hero Banner
export const SilverLuxuryCar: React.FC<{ width?: number; height?: number }> = ({
  width = 280,
  height = 110,
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 320 125"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Shadow */}
    <ellipse
      cx="160"
      cy="116"
      rx="145"
      ry="8"
      fill="rgba(0,0,0,0.18)"
      filter="blur(6px)"
    />
    {/* Car Body Silhouette */}
    <path
      d="M12 92 L28 88 C38 86 52 76 68 74 L102 52 C120 38 148 34 186 34 L232 38 C256 40 274 54 286 68 L308 84 C314 88 316 94 314 98 L304 102 C298 104 290 104 282 102 L266 102 C262 90 248 80 232 80 C216 80 202 90 198 102 L112 102 C108 90 94 80 78 80 C62 80 48 90 44 102 L24 102 C16 102 10 98 12 92 Z"
      fill="url(#silverBody)"
      stroke="#cbd5e1"
      strokeWidth="1.5"
    />
    {/* Cabin Glass / Windshield */}
    <path
      d="M106 52 C122 39 146 36 182 36 L226 40 C242 42 254 52 264 64 L196 64 C162 64 130 58 106 52 Z"
      fill="url(#glassGrad)"
      stroke="#64748b"
      strokeWidth="1"
    />
    {/* Side Windows */}
    <path
      d="M198 42 L228 42 C240 44 250 50 258 60 L198 60 Z"
      fill="#0f172a"
      opacity="0.85"
    />
    <path
      d="M136 40 L192 40 L192 60 L120 60 C124 52 130 44 136 40 Z"
      fill="#0f172a"
      opacity="0.8"
    />
    {/* Window Glare */}
    <path d="M142 41 L178 41 L168 59 L132 59 Z" fill="rgba(255,255,255,0.25)" />
    {/* Headlights (Cyan/White LED DRL) */}
    <path
      d="M284 70 L304 78 C308 80 306 84 300 84 L280 80 Z"
      fill="#38bdf8"
      filter="drop-shadow(0 0 4px #0284c7)"
    />
    <path
      d="M286 73 L300 79"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Taillights (Red LED) */}
    <path
      d="M14 90 L26 88 L24 94 L14 93 Z"
      fill="#ef4444"
      filter="drop-shadow(0 0 3px #dc2626)"
    />
    {/* Wheels (Alloy Wheels with red caliper) */}
    {/* Front Wheel */}
    <circle
      cx="232"
      cy="102"
      r="22"
      fill="#0f172a"
      stroke="#334155"
      strokeWidth="2"
    />
    <circle cx="232" cy="102" r="16" fill="url(#alloyGrad)" />
    <circle cx="232" cy="102" r="7" fill="#0f172a" />
    <path
      d="M228 92 C234 90 238 92 240 96"
      stroke="#ef4444"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Rear Wheel */}
    <circle
      cx="78"
      cy="102"
      r="22"
      fill="#0f172a"
      stroke="#334155"
      strokeWidth="2"
    />
    <circle cx="78" cy="102" r="16" fill="url(#alloyGrad)" />
    <circle cx="78" cy="102" r="7" fill="#0f172a" />
    <path
      d="M74 92 C80 90 84 92 86 96"
      stroke="#ef4444"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Body Aerodynamic Accent Creases */}
    <path
      d="M86 76 C130 76 190 74 278 82"
      stroke="rgba(255,255,255,0.7)"
      strokeWidth="1.5"
    />
    <path d="M104 88 C144 88 180 87 212 90" stroke="#94a3b8" strokeWidth="1" />
    <defs>
      <linearGradient
        id="silverBody"
        x1="12"
        y1="34"
        x2="314"
        y2="104"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#ffffff" />
        <stop offset="0.3" stopColor="#e2e8f0" />
        <stop offset="0.7" stopColor="#cbd5e1" />
        <stop offset="1" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient
        id="glassGrad"
        x1="106"
        y1="36"
        x2="264"
        y2="64"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#1e293b" />
        <stop offset="1" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="alloyGrad" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#f8fafc" />
        <stop offset="0.5" stopColor="#64748b" />
        <stop offset="1" stopColor="#334155" />
      </linearGradient>
    </defs>
  </svg>
);

// Glossy Black Sports Car for Sidebar Widget
export const BlackSportsCarWidget: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 175, height = 70 }) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 200 80"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse
      cx="100"
      cy="74"
      rx="90"
      ry="5"
      fill="rgba(0,0,0,0.3)"
      filter="blur(3px)"
    />
    <path
      d="M10 58 L20 54 C26 52 35 46 45 44 L68 30 C80 22 98 18 122 18 L152 20 C168 22 178 30 186 40 L195 50 C198 53 199 57 197 60 L190 62 C186 63 182 63 176 62 L166 62 C164 54 154 48 144 48 C134 48 124 54 122 62 L70 62 C68 54 58 48 48 48 C38 48 28 54 26 62 L15 62 C12 62 9 60 10 58 Z"
      fill="url(#blackBody)"
      stroke="#334155"
      strokeWidth="1"
    />
    {/* Cabin Window */}
    <path
      d="M70 30 C80 22 96 20 120 20 L148 22 C158 24 166 30 172 38 L130 38 C108 38 88 34 70 30 Z"
      fill="#020617"
    />
    <path d="M94 22 L116 22 L110 36 L88 36 Z" fill="rgba(255,255,255,0.2)" />
    {/* Red Calipers & Sport Wheels */}
    <circle
      cx="144"
      cy="62"
      r="14"
      fill="#020617"
      stroke="#1e293b"
      strokeWidth="1.5"
    />
    <circle cx="144" cy="62" r="10" fill="#334155" />
    <circle cx="144" cy="62" r="4" fill="#020617" />
    <path
      d="M141 55 C145 54 148 55 149 58"
      stroke="#ef4444"
      strokeWidth="2.5"
      strokeLinecap="round"
    />

    <circle
      cx="48"
      cy="62"
      r="14"
      fill="#020617"
      stroke="#1e293b"
      strokeWidth="1.5"
    />
    <circle cx="48" cy="62" r="10" fill="#334155" />
    <circle cx="48" cy="62" r="4" fill="#020617" />
    <path
      d="M45 55 C49 54 52 55 53 58"
      stroke="#ef4444"
      strokeWidth="2.5"
      strokeLinecap="round"
    />

    {/* Blue LED Headlight */}
    <path
      d="M182 42 L194 48 L188 51 Z"
      fill="#38bdf8"
      filter="drop-shadow(0 0 3px #0284c7)"
    />
    <defs>
      <linearGradient
        id="blackBody"
        x1="10"
        y1="18"
        x2="197"
        y2="62"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#1e293b" />
        <stop offset="0.4" stopColor="#0f172a" />
        <stop offset="1" stopColor="#020617" />
      </linearGradient>
    </defs>
  </svg>
);
