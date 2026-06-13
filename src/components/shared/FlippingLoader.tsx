import React, { useState, useEffect } from 'react';
import { Camera, Sparkles, Printer, Image as ImageIcon } from 'lucide-react';

interface FlippingLoaderProps {
  fullscreen?: boolean;
  message?: string;
}

export default function FlippingLoader({ 
  fullscreen = true, 
  message = "Syncing with Database..." 
}: FlippingLoaderProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStep(prev => prev + 1);
    }, 1200); // Flip every 1.2s for a relaxed luxury feel
    return () => clearInterval(interval);
  }, []);

  const icons = [Camera, Sparkles, Printer, ImageIcon];
  
  // Decide which icons are on the front and back face
  const isEven = step % 2 === 0;
  const FrontIcon = isEven ? icons[step % 4] : icons[(step + 1) % 4];
  const BackIcon = isEven ? icons[(step + 1) % 4] : icons[step % 4];

  const content = (
    <div className="flex flex-col items-center justify-center select-none">
      {/* Golden Glowing Ambient Light Behind Card */}
      <div className="relative flex items-center justify-center w-32 h-32">
        <div className="absolute inset-0 bg-[#C9A84C]/10 rounded-full blur-2xl animate-pulse-slow" />
        
        {/* Flipping Container */}
        <div className="w-20 h-20 perspective-1000">
          <div 
            className="w-full h-full relative preserve-3d"
            style={{ 
              transform: `rotateY(${step * 180}deg)`, 
              transition: 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)' 
            }}
          >
            {/* Front Card Face */}
            <div className="absolute inset-0 w-full h-full rounded-2xl bg-white border border-[#C9A84C]/30 flex items-center justify-center backface-hidden shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
              {React.createElement(FrontIcon, { 
                className: "w-9 h-9 text-[#C9A84C] drop-shadow-[0_0_8px_rgba(201,168,76,0.2)]" 
              })}
            </div>
            
            {/* Back Card Face (Rotated 180 degrees initially) */}
            <div 
              className="absolute inset-0 w-full h-full rounded-2xl bg-white border border-[#C9A84C]/30 flex items-center justify-center backface-hidden shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
              style={{ transform: 'rotateY(180deg)' }}
            >
              {React.createElement(BackIcon, { 
                className: "w-9 h-9 text-[#C9A84C] drop-shadow-[0_0_8px_rgba(201,168,76,0.2)]" 
              })}
            </div>
          </div>
        </div>
      </div>
      
      {/* Loading Message */}
      <p className="mt-4 text-[10px] font-mono font-bold tracking-[3px] text-[#C9A84C]/90 uppercase animate-pulse">
        {message}
      </p>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/80 backdrop-blur-sm animate-in fade-in duration-300">
        {content}
      </div>
    );
  }

  return (
    <div className="w-full py-12 flex items-center justify-center">
      {content}
    </div>
  );
}
