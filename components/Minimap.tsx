import React from 'react';
import { Entity, Character, EntityType } from '../types';
import { MAP_SIZE } from '../constants';

interface MinimapProps {
  player: Character;
  hunter: Character; // Usually hidden unless special skill
  ciphers: Entity[];
  showHunter: boolean; // Only if close or specific conditions
}

export const Minimap: React.FC<MinimapProps> = ({ player, ciphers }) => {
  const scale = 0.1; // 10% size
  
  return (
    <div className="absolute top-4 right-4 bg-slate-900/80 border-2 border-slate-600 rounded-lg p-1 overflow-hidden z-50 shadow-xl"
         style={{ width: 200, height: 200 }}>
      <div className="relative w-full h-full bg-slate-800/50">
        {/* Player Dot */}
        <div 
            className="absolute w-2 h-2 bg-yellow-400 rounded-full z-10 transform -translate-x-1/2 -translate-y-1/2"
            style={{ 
                left: `${(player.x / MAP_SIZE.width) * 100}%`, 
                top: `${(player.y / MAP_SIZE.height) * 100}%` 
            }}
        />

        {/* Ciphers */}
        {ciphers.map(c => (
            <div 
                key={c.id}
                className={`absolute w-1.5 h-1.5 rounded-full transform -translate-x-1/2 -translate-y-1/2 ${(c as any).isCompleted ? 'bg-green-500' : 'bg-cyan-400'}`}
                style={{ 
                    left: `${(c.x / MAP_SIZE.width) * 100}%`, 
                    top: `${(c.y / MAP_SIZE.height) * 100}%` 
                }}
            />
        ))}
        
        <div className="absolute bottom-1 left-1 text-[8px] text-gray-400">Map Signal</div>
      </div>
    </div>
  );
};