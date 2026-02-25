import React from 'react';

export const Logo: React.FC<{ className?: string, size?: number }> = ({ className = "", size = 40 }) => {
  return (
    <div 
      className={`relative flex items-center justify-center rounded-2xl urim-gradient overflow-hidden shadow-lg shadow-urim-primary/30 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Stylized feathers */}
      <svg 
        viewBox="0 0 100 100" 
        className="absolute inset-0 w-full h-full p-2"
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Pink Feather */}
        <path 
          d="M45 20C45 20 35 40 40 60C45 80 55 85 55 85C55 85 50 75 50 60C50 45 55 30 55 30L45 20Z" 
          fill="#F72585" 
          transform="rotate(-10 50 50)"
        />
        {/* White Feather */}
        <path 
          d="M55 30C55 30 65 45 60 65C55 85 45 90 45 90C45 90 50 80 50 65C50 50 45 35 45 35L55 30Z" 
          fill="white" 
          transform="rotate(10 50 50)"
        />
      </svg>
      <span className="relative z-10 text-[11px] font-black text-[#FEE440] tracking-tighter mt-10 drop-shadow-md">URIM</span>
    </div>
  );
};
