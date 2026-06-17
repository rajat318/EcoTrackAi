import React from 'react';

interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({ message = 'Calibrating Environmental Matrices...' }: LoadingStateProps) {
  return (
    <div 
      className="p-16 sm:p-32 text-center text-xs space-y-4 flex flex-col items-center justify-center min-h-[300px]"
      role="progressbar"
      aria-busy="true"
      aria-valuetext={message}
    >
      <div className="relative flex items-center justify-center">
        {/* Animated concentric rings */}
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent animate-spin rounded-full" />
        <div className="w-12 h-12 border-4 border-emerald-100 rounded-full absolute -z-10" />
      </div>
      <p className="font-extrabold uppercase tracking-wider text-emerald-800 animate-pulse font-sans">
        {message}
      </p>
    </div>
  );
}
