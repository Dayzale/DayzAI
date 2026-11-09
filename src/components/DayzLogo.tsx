import React from 'react';

/**
 * Official DayzAI Logo
 * Per user instruction: Black squircle with white 'D' + internal sparkle ✦ + electric blue dot at top right.
 * Wordmark: "Dayz" + vibrant electric blue "AI".
 * Direct asset: /assets/aistudio/_________________________DayzAI_28275bfe.png
 */

interface DayzIconProps {
  className?: string;
  size?: number;
}

export const DayzOfficialImage: React.FC<{ className?: string; alt?: string }> = ({
  className = 'h-10 w-auto',
  alt = 'DayzAI',
}) => {
  return (
    <img
      src="/assets/aistudio/_________________________DayzAI_28275bfe.png"
      alt={alt}
      className={`${className} object-contain select-none`}
    />
  );
};

export const DayzIcon: React.FC<DayzIconProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 drop-shadow-sm select-none`}
    >
      {/* Black rounded squircle base */}
      <rect
        x="6"
        y="6"
        width="88"
        height="88"
        rx="24"
        fill="#050811"
        stroke="#1e293b"
        strokeWidth="2"
      />

      {/* Bold White futuristic 'D' outline */}
      <path
        d="M26 24C26 21.7909 27.7909 20 30 20H53C67.9117 20 80 32.0883 80 47C80 61.9117 67.9117 74 53 74H30C27.7909 74 26 72.2091 26 70V24Z"
        fill="#ffffff"
      />

      {/* Inner geometric cut-out of 'D' */}
      <path
        d="M39 33H51C58.732 33 65 39.268 65 47C65 54.732 58.732 61 51 61H39V33Z"
        fill="#050811"
      />

      {/* Signature 4-point sparkle ✦ in the counter of 'D' */}
      <path
        d="M52 40C52 44.5 53.8 46.2 58 47C53.8 47.8 52 49.5 52 54C52 49.5 50.2 47.8 46 47C50.2 46.2 52 44.5 52 40Z"
        fill="#ffffff"
      />

      {/* Electric Blue Dot on top right */}
      <circle
        cx="78"
        cy="22"
        r="7.5"
        fill="#2563eb"
        stroke="#050811"
        strokeWidth="2.5"
      />
    </svg>
  );
};

export const DayzWordmark: React.FC<{ className?: string; isLight?: boolean }> = ({
  className = '',
  isLight = false,
}) => {
  return (
    <div className={`flex items-center font-black tracking-tight text-xl ${className}`}>
      <span className={isLight ? 'text-black font-extrabold' : 'text-white font-extrabold'}>
        Dayz
      </span>
      <span className="text-[#2563eb] font-black ml-0.5">AI</span>
    </div>
  );
};

export const DayzFullLogo: React.FC<{
  className?: string;
  isLight?: boolean;
  iconClassName?: string;
}> = ({ className = '', isLight = false, iconClassName = 'w-8 h-8' }) => {
  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <DayzIcon className={iconClassName} />
      <DayzWordmark isLight={isLight} />
    </div>
  );
};
