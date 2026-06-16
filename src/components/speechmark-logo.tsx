import React from "react";

export function SpeechmarkLogo({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <div 
      className={`bg-v-red flex items-center justify-center rounded-card shrink-0 transition-transform duration-300 hover:scale-105 ${className}`}
      id="speechmark-logo-orb"
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-1/2 h-1/2 text-v-ondark"
      >
        {/* Stylized single quotation teardrop/speechmark representing Vodafone's emblem */}
        <path d="M14.5 5.5c-3.3 0-6 2.7-6 6v3.5c0 1.9 1.6 3.5 3.5 3.5h3.5c1.9 0 3.5-1.6 3.5-3.5v-3.5c0-3.3-2.7-6-6-6zm1.5 9.5c0 .8-.7 1.5-1.5 1.5h-2c-.8 0-1.5-.7-1.5-1.5V12c0-1.7 1.3-3 3-3s3 1.3 3 3v3z" />
        <path d="M12.5 11c-.8 0-1.5.7-1.5 1.5s.7 1.5 1.5 1.5 1.5-.7 1.5-1.5-.7-1.5-1.5-1.5z" />
      </svg>
    </div>
  );
}
