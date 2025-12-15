import React, { useRef, useEffect } from 'react';
import { GameState, EntityType } from '../types';
import { CHAR_SIZE, MAP_SIZE } from '../constants';
import { AlertTriangle, Lock, Unlock, DoorOpen, Skull, Zap } from 'lucide-react';

interface GameViewProps {
  gameState: GameState;
  viewportSize: { width: number, height: number };
}

export const GameView: React.FC<GameViewProps> = ({ gameState, viewportSize }) => {
  const { player, hunter, survivors, ciphers, mapObjects } = gameState;
  
  // Calculate camera position (centered on player)
  const cameraX = Math.min(Math.max(player.x - viewportSize.width / 2, 0), MAP_SIZE.width - viewportSize.width);
  const cameraY = Math.min(Math.max(player.y - viewportSize.height / 2, 0), MAP_SIZE.height - viewportSize.height);

  // Helper for inline styles
  const getStyle = (entity: any) => ({
    left: entity.x,
    top: entity.y,
    width: entity.width,
    height: entity.height,
    transform: `translate(-50%, -50%) rotate(${entity.rotation || 0}deg)`,
  });

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 cursor-crosshair">
      {/* World Container - Moves opposite to camera */}
      <div 
        className="absolute transition-transform duration-75 linear origin-top-left"
        style={{ 
          width: MAP_SIZE.width, 
          height: MAP_SIZE.height,
          transform: `translate3d(${-cameraX}px, ${-cameraY}px, 0)` 
        }}
      >
        {/* Grid Floor Pattern */}
        <div className="absolute inset-0 opacity-10" 
             style={{ 
                backgroundImage: 'linear-gradient(#334155 1px, transparent 1px), linear-gradient(90deg, #334155 1px, transparent 1px)',
                backgroundSize: '100px 100px'
             }} 
        />

        {/* --- Render Map Objects --- */}
        {mapObjects.map(obj => {
             if (obj.type === EntityType.WALL) {
                 return (
                    <div key={obj.id} className="absolute bg-slate-800 border border-slate-600 shadow-xl" style={getStyle(obj)}>
                        <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] opacity-50"></div>
                    </div>
                 );
             }
             if (obj.type === EntityType.WINDOW) {
                 return (
                    <div key={obj.id} className="absolute bg-red-900/30 border-2 border-red-500/50 flex items-center justify-center" style={getStyle(obj)}>
                        <div className="w-full h-2 bg-red-800"></div>
                    </div>
                 );
             }
             if (obj.type === EntityType.EXIT_GATE) {
                 return (
                     <div key={obj.id} className="absolute bg-stone-900 border-4 border-yellow-600 flex flex-col items-center justify-center z-0" style={getStyle(obj)}>
                         {gameState.gateOpen ? <DoorOpen size={40} className="text-yellow-400" /> : <Lock size={40} className="text-gray-400" />}
                         <span className="text-xs text-yellow-500 font-bold mt-1">EXIT</span>
                     </div>
                 );
             }
             if (obj.type === EntityType.CHAIR) {
                 return (
                     <div key={obj.id} className="absolute flex items-center justify-center z-10" style={getStyle(obj)}>
                         <div className="w-full h-full border-4 border-red-900 bg-red-950 rounded-lg flex items-center justify-center shadow-lg">
                             <Skull size={24} className="text-red-500 opacity-50" />
                         </div>
                     </div>
                 )
             }
             return null;
        })}

        {/* --- Render Ciphers --- */}
        {ciphers.map(cipher => (
          <div key={cipher.id} className="absolute z-20" style={getStyle(cipher)}>
            {/* Model */}
            <div className={`w-full h-full border-2 ${cipher.isCompleted ? 'border-green-500 bg-green-900/20' : 'border-cyan-500 bg-cyan-900/20'} flex flex-col items-center justify-center relative shadow-[0_0_15px_rgba(34,211,238,0.3)]`}>
                <Zap size={20} className={cipher.isCompleted ? 'text-green-400' : 'text-cyan-400 animate-pulse'} />
                {/* Antenna */}
                <div className={`absolute -top-6 left-1/2 w-1 h-6 ${cipher.isCompleted ? 'bg-green-500' : 'bg-cyan-500'} -translate-x-1/2`}>
                     <div className={`absolute -top-1 left-1/2 w-3 h-3 rounded-full ${cipher.isCompleted ? 'bg-green-400' : 'bg-cyan-400 animate-ping'} -translate-x-1/2`}></div>
                </div>
            </div>
            
            {/* Progress Bar in World */}
            {!cipher.isCompleted && cipher.progress > 0 && (
                <div className="absolute -bottom-4 left-0 w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-400 transition-all duration-200" style={{ width: `${cipher.progress}%` }}></div>
                </div>
            )}
          </div>
        ))}

        {/* --- Render Bots (Survivors) --- */}
        {survivors.map(surv => (
            <div key={surv.id} className="absolute z-30 transition-transform duration-100 linear" style={getStyle(surv)}>
                <div className={`w-full h-full rounded-full border-2 ${surv.health < 2 ? 'border-red-500 bg-red-900/40' : 'border-blue-400 bg-blue-900/40'} flex items-center justify-center relative shadow-lg`}>
                    <span className="text-xs font-bold text-white">{surv.id.substring(0, 1)}</span>
                    {surv.state === 'chaired' && <Lock className="absolute -top-4 text-red-500 w-4 h-4 animate-bounce" />}
                </div>
            </div>
        ))}

        {/* --- Render Hunter --- */}
        <div className="absolute z-40 transition-transform duration-75 linear" style={getStyle(hunter)}>
            {/* Red Light Cone */}
            <div 
                className="absolute top-1/2 left-1/2 w-[400px] h-[400px] rounded-full pointer-events-none -translate-x-1/2 -translate-y-1/2"
                style={{
                    background: 'radial-gradient(circle, rgba(220,38,38,0.4) 0%, rgba(220,38,38,0) 60%)',
                    opacity: 0.8,
                }}
            />
            {/* Hunter Body */}
            <div className="relative w-full h-full bg-red-950 rounded-full border-4 border-red-600 shadow-[0_0_30px_rgba(220,38,38,0.6)] flex items-center justify-center">
                 <div className="w-10/12 h-10/12 bg-black rounded-full"></div>
                 {/* Direction Indicator */}
                 <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[20px] border-b-red-600"></div>
            </div>
        </div>

        {/* --- Render Player (User) --- */}
        <div className="absolute z-50 transition-transform duration-75 linear" style={getStyle(player)}>
            <div className={`relative w-full h-full rounded-full border-4 ${player.health === 2 ? 'border-yellow-400 bg-yellow-900/50' : player.health === 1 ? 'border-orange-500 bg-orange-900/50' : 'border-red-600 bg-red-900/80'} flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.3)]`}>
                 <span className="font-creepster text-white text-lg">YOU</span>
                 {/* Direction */}
                 <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-2 h-2 bg-yellow-200 rounded-full"></div>
            </div>
            {player.state === 'decoding' && (
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 text-cyan-400 font-bold text-xs animate-bounce">
                    DECODING...
                </div>
            )}
            {player.state === 'chaired' && (
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 text-red-500 font-bold text-xs animate-bounce bg-black px-2 py-1 rounded">
                    HELP ME!
                </div>
            )}
        </div>

      </div>
    </div>
  );
};