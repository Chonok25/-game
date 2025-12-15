import React from 'react';

interface SkillCheckProps {
  progress: number; // 0-100
  targetStart: number;
  targetEnd: number;
  onHit: () => void;
}

export const SkillCheck: React.FC<SkillCheckProps> = ({ progress, targetStart, targetEnd }) => {
  // Convert 0-100 linear to rotation degrees (-90 to 270 for a full circle starting top)
  const rotation = (progress / 100) * 360;
  
  const startDeg = (targetStart / 100) * 360;
  const endDeg = (targetEnd / 100) * 360;
  const size = endDeg - startDeg;

  return (
    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
      <div className="relative w-48 h-48">
        {/* Outer Ring */}
        <div className="absolute inset-0 rounded-full border-4 border-slate-700 bg-slate-900/90 shadow-2xl"></div>
        
        {/* Safe Zone (Conic Gradient hack) */}
        <div 
            className="absolute inset-0 rounded-full"
            style={{
                background: `conic-gradient(transparent ${startDeg}deg, #fbbf24 ${startDeg}deg ${endDeg}deg, transparent ${endDeg}deg)`,
                opacity: 0.8
            }}
        ></div>

        {/* Center decorative */}
        <div className="absolute top-1/2 left-1/2 w-32 h-32 bg-slate-800 rounded-full transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center border border-slate-600">
             <span className="text-white font-bold text-xl animate-pulse">SPACE</span>
        </div>

        {/* Needle */}
        <div 
            className="absolute top-0 left-1/2 w-1 h-1/2 origin-bottom bg-red-600 shadow-lg transition-transform duration-75 ease-linear"
            style={{ 
                transform: `translateX(-50%) rotate(${rotation}deg)`,
                transformOrigin: '50% 100%'
            }}
        >
             <div className="w-3 h-3 bg-red-500 rounded-full absolute -top-1 left-1/2 transform -translate-x-1/2"></div>
        </div>
      </div>
    </div>
  );
};