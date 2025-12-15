import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameView } from './components/GameView';
import { Minimap } from './components/Minimap';
import { SkillCheck } from './components/SkillCheck';
import { GameState, GameStatus, EntityType, Character, Cipher, ChatMessage } from './types';
import { 
  MAP_SIZE, VIEWPORT_SIZE, SURVIVOR_SPEED, HUNTER_SPEED, 
  CHAR_SIZE, CIPHER_SIZE, INITIAL_GAME_STATE, 
  INTERACTION_RADIUS, DECODE_RATE, CALIBRATION_CHANCE, 
  CALIBRATION_SPEED, TERROR_RADIUS, QUICK_MESSAGES,
  CIPHERS_NEEDED, CHAIR_TIME_LIMIT,
  HUNTER_ATTACK_RANGE
} from './constants';
import { Heart, Activity, Zap, MessageSquare, AlertOctagon, Footprints, Lock } from 'lucide-react';

// --- Helper Functions ---
const distance = (a: {x: number, y: number}, b: {x: number, y: number}) => Math.sqrt(Math.pow(b.x - a.x, 2) + Math.pow(b.y - a.y, 2));

const checkCollision = (x: number, y: number, radius: number, objects: any[]) => {
  for (const obj of objects) {
    if (obj.type === EntityType.WALL) {
      // AABB collision
      if (x + radius > obj.x - obj.width/2 && x - radius < obj.x + obj.width/2 &&
          y + radius > obj.y - obj.height/2 && y - radius < obj.y + obj.height/2) {
            return true;
      }
    }
  }
  return false;
};

// --- Initial Data Generation ---
const generateMap = () => {
  const walls = [];
  // Borders
  walls.push({ id: 'w1', type: EntityType.WALL, x: MAP_SIZE.width/2, y: -10, width: MAP_SIZE.width, height: 20 });
  walls.push({ id: 'w2', type: EntityType.WALL, x: MAP_SIZE.width/2, y: MAP_SIZE.height+10, width: MAP_SIZE.width, height: 20 });
  walls.push({ id: 'w3', type: EntityType.WALL, x: -10, y: MAP_SIZE.height/2, width: 20, height: MAP_SIZE.height });
  walls.push({ id: 'w4', type: EntityType.WALL, x: MAP_SIZE.width+10, y: MAP_SIZE.height/2, width: 20, height: MAP_SIZE.height });
  
  // Random Obstacles & Windows
  for(let i=0; i<30; i++) {
     const w = Math.random() > 0.5 ? 200 : 20;
     const h = w === 200 ? 20 : 200;
     const x = Math.random() * (MAP_SIZE.width - 200) + 100;
     const y = Math.random() * (MAP_SIZE.height - 200) + 100;
     walls.push({ id: `wall-${i}`, type: EntityType.WALL, x, y, width: w, height: h });
     
     // Add a window near some walls
     if (Math.random() > 0.7) {
        walls.push({ 
            id: `win-${i}`, 
            type: EntityType.WINDOW, 
            x: w > h ? x : x + 30, 
            y: w > h ? y + 30 : y, 
            width: w > h ? 60 : 20, 
            height: w > h ? 20 : 60 
        });
     }
  }

  // Ciphers
  const ciphers: Cipher[] = [];
  for(let i=0; i<5; i++) {
      ciphers.push({
          id: `c-${i}`, type: EntityType.CIPHER,
          x: Math.random() * (MAP_SIZE.width - 200) + 100,
          y: Math.random() * (MAP_SIZE.height - 200) + 100,
          width: CIPHER_SIZE, height: CIPHER_SIZE,
          progress: 0, isCompleted: false
      });
  }

  // Chairs
  const chairs = [];
  for(let i=0; i<6; i++) {
      chairs.push({
          id: `chair-${i}`, type: EntityType.CHAIR,
          x: Math.random() * (MAP_SIZE.width - 200) + 100,
          y: Math.random() * (MAP_SIZE.height - 200) + 100,
          width: 50, height: 50
      });
  }

  // Gate
  const gate = { id: 'gate', type: EntityType.EXIT_GATE, x: MAP_SIZE.width / 2, y: 50, width: 120, height: 60 };
  
  return { objects: [...walls, ...chairs, gate], ciphers };
};

const mapData = generateMap();

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    status: GameStatus.MENU,
    player: { id: 'p1', type: EntityType.PLAYER, x: 200, y: 200, width: CHAR_SIZE, height: CHAR_SIZE, health: 2, state: 'idle', speed: SURVIVOR_SPEED },
    survivors: [
        { id: 'Bot1', type: EntityType.BOT_SURVIVOR, x: 300, y: 300, width: CHAR_SIZE, height: CHAR_SIZE, health: 2, state: 'idle', speed: SURVIVOR_SPEED },
        { id: 'Bot2', type: EntityType.BOT_SURVIVOR, x: 400, y: 200, width: CHAR_SIZE, height: CHAR_SIZE, health: 2, state: 'idle', speed: SURVIVOR_SPEED },
        { id: 'Bot3', type: EntityType.BOT_SURVIVOR, x: 200, y: 400, width: CHAR_SIZE, height: CHAR_SIZE, health: 2, state: 'idle', speed: SURVIVOR_SPEED }
    ],
    hunter: { id: 'h1', type: EntityType.HUNTER, x: MAP_SIZE.width - 200, y: MAP_SIZE.height - 200, width: CHAR_SIZE, height: CHAR_SIZE, health: 2, state: 'idle', speed: HUNTER_SPEED },
    ciphers: mapData.ciphers,
    mapObjects: mapData.objects,
    ciphersCompleted: 0,
    gateOpen: false,
    heartbeatIntensity: 0,
    calibration: null
  });

  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
  const keys = useRef<{ [key: string]: boolean }>({});
  const gameLoopRef = useRef<number | undefined>(undefined);
  
  // Audio Refs (Simulated)
  const heartbeatAudio = useRef<HTMLAudioElement | null>(null);

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        keys.current[e.key.toLowerCase()] = true;
        
        // Calibration Hit
        if (e.code === 'Space' && gameState.calibration?.active) {
            handleCalibrationHit();
        } else if (e.code === 'Space' && !gameState.calibration?.active && gameState.player.state !== 'chaired') {
            // Vault Attempt
            attemptVault();
        }
    };
    const handleKeyUp = (e: KeyboardEvent) => keys.current[e.key.toLowerCase()] = false;

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState.calibration]);

  // Calibration Logic
  const handleCalibrationHit = () => {
     setGameState(prev => {
         if (!prev.calibration) return prev;
         const { progress, targetStart, targetEnd } = prev.calibration;
         const isSuccess = progress >= targetStart && progress <= targetEnd;
         
         // Apply effect
         const newCiphers = prev.ciphers.map(c => {
             // Find closest cipher being decoded
             if (distance(prev.player, c) < INTERACTION_RADIUS) {
                 return { ...c, progress: Math.min(100, c.progress + (isSuccess ? 5 : -10)) };
             }
             return c;
         });

         return {
             ...prev,
             ciphers: newCiphers,
             calibration: { ...prev.calibration, active: false, success: isSuccess }
         };
     });
     
     // Close calibration result after delay
     setTimeout(() => {
         setGameState(prev => ({ ...prev, calibration: null }));
     }, 500);
  };

  const attemptVault = () => {
      // Find nearby window
      setGameState(prev => {
        const nearbyWindow = prev.mapObjects.find(obj => obj.type === EntityType.WINDOW && distance(prev.player, obj) < 60);
        if (nearbyWindow) {
            // Determine direction
            const dx = nearbyWindow.x - prev.player.x;
            const dy = nearbyWindow.y - prev.player.y;
            // Teleport to other side
            const jumpDist = 80;
            const norm = Math.sqrt(dx*dx + dy*dy);
            const newX = prev.player.x + (dx/norm) * jumpDist;
            const newY = prev.player.y + (dy/norm) * jumpDist;
            
            if (!checkCollision(newX, newY, prev.player.width/2, prev.mapObjects)) {
                return {
                    ...prev,
                    player: { ...prev.player, x: newX, y: newY, state: 'kiting' }
                };
            }
        }
        return prev;
      });
  };

  const startGame = () => {
      setGameState(prev => ({
          ...prev,
          status: GameStatus.PLAYING,
          player: { ...prev.player, health: 2, state: 'idle', x: 200, y: 200 },
          hunter: { ...prev.hunter, x: MAP_SIZE.width - 200, y: MAP_SIZE.height - 200 },
          ciphersCompleted: 0,
          gateOpen: false,
          calibration: null
      }));
  };

  // --- Main Game Loop ---
  const update = useCallback(() => {
    if (gameState.status !== GameStatus.PLAYING) return;

    setGameState(prev => {
        const player = { ...prev.player };
        const hunter = { ...prev.hunter };
        let survivors = [...prev.survivors];
        let ciphers = [...prev.ciphers];
        let calibration = prev.calibration ? { ...prev.calibration } : null;
        let ciphersCompleted = prev.ciphersCompleted;
        let gateOpen = prev.gateOpen;

        // 1. Player Movement
        if (player.state !== 'chaired' && player.health > 0) {
            let dx = 0;
            let dy = 0;
            if (keys.current['w'] || keys.current['arrowup']) dy -= 1;
            if (keys.current['s'] || keys.current['arrowdown']) dy += 1;
            if (keys.current['a'] || keys.current['arrowleft']) dx -= 1;
            if (keys.current['d'] || keys.current['arrowright']) dx += 1;

            if (dx !== 0 || dy !== 0) {
                // Normalize speed
                const length = Math.sqrt(dx*dx + dy*dy);
                dx /= length;
                dy /= length;
                
                const speed = player.speed * (player.health === 1 ? 0.8 : 1);
                const newX = player.x + dx * speed;
                const newY = player.y + dy * speed;

                if (!checkCollision(newX, player.y, player.width/2, prev.mapObjects)) player.x = newX;
                if (!checkCollision(player.x, newY, player.height/2, prev.mapObjects)) player.y = newY;
                
                player.state = 'running';
                
                // Rotation
                player.rotation = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
            } else {
                if (player.state === 'running') player.state = 'idle';
            }
        }

        // 2. Interaction (Decoding)
        let isDecoding = false;
        if (player.state !== 'chaired' && player.health > 0) {
             const nearbyCipher = ciphers.find(c => !c.isCompleted && distance(player, c) < INTERACTION_RADIUS);
             if (nearbyCipher) {
                 // Auto decode if idle near cipher? No, require proximity. Let's assume if moving = stop decoding.
                 if (player.state === 'idle' || player.state === 'decoding') {
                    isDecoding = true;
                    player.state = 'decoding';
                    nearbyCipher.progress += DECODE_RATE;
                    if (nearbyCipher.progress >= 100) {
                        nearbyCipher.progress = 100;
                        nearbyCipher.isCompleted = true;
                        ciphersCompleted++;
                        addLog("Cipher Machine primed!");
                    }

                    // Trigger Calibration
                    if (!calibration && Math.random() < CALIBRATION_CHANCE && nearbyCipher.progress < 95) {
                        calibration = {
                            active: true,
                            progress: 0,
                            targetStart: 60 + Math.random() * 20,
                            targetEnd: 0, // set below
                            success: null
                        };
                        calibration.targetEnd = calibration.targetStart + 15;
                    }
                 }
             } else {
                 if (player.state === 'decoding') player.state = 'idle';
             }
        }

        // Update Calibration
        if (calibration && calibration.active) {
            calibration.progress += CALIBRATION_SPEED;
            if (calibration.progress >= 100) {
                // Missed
                calibration.active = false;
                calibration.success = false;
                // Regression
                const c = ciphers.find(cip => distance(player, cip) < INTERACTION_RADIUS);
                if (c) c.progress = Math.max(0, c.progress - 10);
                setTimeout(() => setGameState(g => ({...g, calibration: null})), 500);
            }
        }

        // 3. Hunter AI
        // Simple state machine: Find nearest survivor -> Chase -> Attack
        let target = null;
        let minDist = Infinity;
        const allSurv = [player, ...survivors];
        
        // Pick Target
        allSurv.forEach(s => {
            if (s.state === 'chaired') return;
            const d = distance(hunter, s);
            if (d < minDist) {
                minDist = d;
                target = s;
            }
        });

        if (target) {
            const dx = target.x - hunter.x;
            const dy = target.y - hunter.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist < HUNTER_ATTACK_RANGE) {
                // Attack Cooldown check skipped for MVP simplicity, just hit
                if (Math.random() < 0.05) { // 5% chance per frame when in range to swing
                   if (target.id === player.id) {
                       player.health--;
                       if (player.health <= 0) {
                           player.state = 'chaired'; // Instant chair for MVP flow
                           player.chairTimer = CHAIR_TIME_LIMIT;
                           addLog("You have been incapacitated!");
                       } else {
                           addLog("You took a hit!");
                           // Boost survivor speed briefly (hit boost)
                           player.x += (dx/dist) * 100; 
                           player.y += (dy/dist) * 100;
                       }
                   } else {
                       // Bot hit
                       const bot = survivors.find(b => b.id === target!.id);
                       if (bot) {
                           bot.health--;
                           if (bot.health <= 0) {
                               bot.state = 'chaired';
                               bot.chairTimer = CHAIR_TIME_LIMIT;
                               addLog(`${bot.id} was downed!`);
                           } else {
                               // Bot run
                               bot.x += (dx/dist) * 100;
                               bot.y += (dy/dist) * 100;
                           }
                       }
                   }
                }
            } else {
                // Move towards target
                const moveX = (dx/dist) * hunter.speed;
                const moveY = (dy/dist) * hunter.speed;
                if (!checkCollision(hunter.x + moveX, hunter.y, hunter.width/2, prev.mapObjects)) hunter.x += moveX;
                if (!checkCollision(hunter.x, hunter.y + moveY, hunter.height/2, prev.mapObjects)) hunter.y += moveY;
                hunter.rotation = Math.atan2(dy, dx) * (180/Math.PI) + 90;
            }
        }

        // 4. Bot Logic (Simplified)
        survivors = survivors.map(bot => {
            if (bot.state === 'chaired') {
                if (bot.chairTimer && bot.chairTimer > 0) bot.chairTimer--;
                else bot.health = -1; // Eliminated
                return bot;
            }

            // Run from hunter if close
            const dHunter = distance(bot, hunter);
            if (dHunter < TERROR_RADIUS) {
                const dx = bot.x - hunter.x;
                const dy = bot.y - hunter.y;
                // Run away
                bot.x += (dx/dHunter) * bot.speed;
                bot.y += (dy/dHunter) * bot.speed;
                bot.state = 'running';
                return bot;
            }

            // Otherwise find cipher
            const targetCipher = ciphers.find(c => !c.isCompleted);
            if (targetCipher) {
                const dCip = distance(bot, targetCipher);
                if (dCip < INTERACTION_RADIUS) {
                    bot.state = 'decoding';
                    targetCipher.progress += DECODE_RATE; // Bots assist decoding
                    if (targetCipher.progress >= 100) {
                        targetCipher.progress = 100;
                        targetCipher.isCompleted = true;
                        ciphersCompleted++; // Note: this increments local var, careful with multiples
                    }
                } else {
                    const dx = targetCipher.x - bot.x;
                    const dy = targetCipher.y - bot.y;
                    bot.x += (dx/dCip) * bot.speed;
                    bot.y += (dy/dCip) * bot.speed;
                    bot.state = 'running';
                }
            } else if (gateOpen) {
                 // Run to gate
                 const gate = prev.mapObjects.find(o => o.type === EntityType.EXIT_GATE);
                 if (gate) {
                     const dGate = distance(bot, gate);
                     if (dGate < 50) {
                         // Escaped
                         return null; // Remove from game
                     } else {
                        const dx = gate.x - bot.x;
                        const dy = gate.y - bot.y;
                        bot.x += (dx/dGate) * bot.speed;
                        bot.y += (dy/dGate) * bot.speed;
                     }
                 }
            } else {
                bot.state = 'idle';
            }
            return bot;
        }).filter(Boolean) as Character[];

        // 5. Game Conditions
        if (ciphersCompleted >= CIPHERS_NEEDED && !gateOpen) {
            gateOpen = true;
            addLog("Exit Gate is powered! Escape now!");
        }

        // Check Exit for Player
        if (gateOpen) {
            const gate = prev.mapObjects.find(o => o.type === EntityType.EXIT_GATE);
            if (gate && distance(player, gate) < 50) {
                return { ...prev, status: GameStatus.ESCAPED };
            }
        }

        if (player.state === 'chaired') {
            if (player.chairTimer && player.chairTimer > 0) player.chairTimer--;
            else return { ...prev, status: GameStatus.DIED };
        }

        // Heartbeat
        const distToHunter = distance(player, hunter);
        const intensity = Math.max(0, 1 - (distToHunter / TERROR_RADIUS));

        return {
            ...prev,
            player,
            hunter,
            survivors,
            ciphers,
            calibration,
            ciphersCompleted: ciphers.filter(c => c.isCompleted).length,
            gateOpen,
            heartbeatIntensity: intensity
        };
    });

    gameLoopRef.current = requestAnimationFrame(update);
  }, [gameState.status]);

  useEffect(() => {
    gameLoopRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(gameLoopRef.current!);
  }, [update]);

  // Chat
  const addLog = (text: string) => {
    setChatLog(prev => [{ sender: 'System', text, time: Date.now() }, ...prev].slice(0, 5));
  };
  const sendQuickMsg = (msg: string) => {
      setChatLog(prev => [{ sender: 'Me', text: msg, time: Date.now() }, ...prev].slice(0, 5));
  };

  return (
    <div className="w-full h-screen bg-slate-900 text-white font-sans select-none overflow-hidden relative">
      
      {/* --- MENU SCREEN --- */}
      {gameState.status === GameStatus.MENU && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-[url('https://images.unsplash.com/photo-1509248961158-e54f6934749c?q=80&w=2000&auto=format&fit=crop')] bg-cover">
          <div className="bg-black/80 p-10 rounded-xl border-2 border-red-800 backdrop-blur-sm text-center">
            <h1 className="text-6xl font-creepster text-red-600 mb-4 drop-shadow-[0_0_10px_rgba(220,38,38,0.8)]">Identity V</h1>
            <p className="text-gray-300 mb-6 max-w-md">
              Decode {CIPHERS_NEEDED} ciphers to power the Exit Gate. Avoid the Hunter. Rescue your teammates. Escape.
            </p>
            <div className="space-y-4">
                <div className="flex gap-4 justify-center text-sm text-gray-400 mb-6">
                    <div className="flex items-center"><span className="kbd bg-slate-700 px-2 py-1 rounded mr-2">WASD</span> Move</div>
                    <div className="flex items-center"><span className="kbd bg-slate-700 px-2 py-1 rounded mr-2">SPACE</span> Calibrate / Vault</div>
                </div>
                <button 
                  onClick={startGame}
                  className="px-8 py-3 bg-red-800 hover:bg-red-700 text-white font-bold rounded text-xl transition-all shadow-lg hover:shadow-red-900/50"
                >
                  Start Game
                </button>
            </div>
          </div>
        </div>
      )}

      {/* --- GAME OVER SCREENS --- */}
      {(gameState.status === GameStatus.ESCAPED || gameState.status === GameStatus.DIED) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-black/90">
            <h1 className={`text-6xl font-creepster mb-4 ${gameState.status === GameStatus.ESCAPED ? 'text-green-500' : 'text-red-600'}`}>
                {gameState.status === GameStatus.ESCAPED ? 'ESCAPED' : 'ELIMINATED'}
            </h1>
            <button 
                onClick={() => setGameState(g => ({...g, status: GameStatus.MENU}))}
                className="mt-8 px-6 py-2 border border-white hover:bg-white hover:text-black transition"
            >
                Main Menu
            </button>
        </div>
      )}

      {/* --- HUD --- */}
      {gameState.status === GameStatus.PLAYING && (
          <>
            {/* Heartbeat Overlay */}
            <div 
                className={`absolute inset-0 pointer-events-none transition-opacity duration-300 z-10 radial-gradient-overlay`}
                style={{
                    background: `radial-gradient(circle, transparent 60%, rgba(128,0,0,${gameState.heartbeatIntensity * 0.8}))`,
                    opacity: gameState.heartbeatIntensity > 0.1 ? 1 : 0
                }}
            >
                {/* Visual thump effect */}
                {gameState.heartbeatIntensity > 0.2 && (
                     <div className={`absolute inset-0 border-[20px] border-red-900/30 ${gameState.heartbeatIntensity > 0.6 ? 'heartbeat-fast' : 'heartbeat-effect'}`}></div>
                )}
            </div>

            <GameView gameState={gameState} viewportSize={VIEWPORT_SIZE} />
            
            <Minimap 
                player={gameState.player} 
                hunter={gameState.hunter} 
                ciphers={gameState.ciphers} 
                showHunter={gameState.heartbeatIntensity > 0.5} 
            />

            {/* Top Bar */}
            <div className="absolute top-4 left-4 z-40 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                    <div className="text-2xl font-creepster text-yellow-500">Ciphers Remaining:</div>
                    <div className="text-3xl font-bold text-white">{Math.max(0, CIPHERS_NEEDED - gameState.ciphersCompleted)}</div>
                </div>
                {/* Teammate Status */}
                <div className="flex gap-2 mt-2">
                    <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center bg-slate-800 ${gameState.player.health === 2 ? 'border-green-500' : gameState.player.health === 1 ? 'border-yellow-500' : 'border-red-500'}`}>
                         <span className="font-bold text-xs">YOU</span>
                    </div>
                    {gameState.survivors.map(s => (
                        <div key={s.id} className={`w-10 h-10 rounded-full border-2 flex items-center justify-center bg-slate-800 relative ${s.health === 2 ? 'border-green-500' : s.health === 1 ? 'border-yellow-500' : 'border-red-500'}`}>
                            <span className="font-bold text-xs">{s.id.charAt(0)}</span>
                            {s.state === 'chaired' && <Lock size={12} className="absolute -top-1 -right-1 text-red-500 bg-black rounded-full p-0.5" />}
                        </div>
                    ))}
                </div>
            </div>
            
            {/* Interaction Prompt */}
            {gameState.player.state === 'decoding' && (
                <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 z-40">
                     <div className="flex items-center gap-2 bg-slate-900/80 px-4 py-2 rounded-full border border-cyan-500 animate-pulse">
                         <Zap size={16} className="text-cyan-400" />
                         <span className="text-cyan-200 font-bold tracking-widest">DECODING...</span>
                     </div>
                </div>
            )}

            {/* Skill Check UI */}
            {gameState.calibration?.active && (
                <SkillCheck 
                    progress={gameState.calibration.progress}
                    targetStart={gameState.calibration.targetStart}
                    targetEnd={gameState.calibration.targetEnd}
                    onHit={() => {}} // Handled by key listener
                />
            )}
            
            {/* Calibration Result Feedback */}
            {gameState.calibration && gameState.calibration.active === false && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
                     {gameState.calibration.success ? (
                         <div className="text-4xl font-bold text-yellow-400 drop-shadow-md scale-150 transition-transform">PERFECT!</div>
                     ) : (
                         <div className="text-4xl font-bold text-red-600 drop-shadow-md rotate-12 transition-transform">MISS!</div>
                     )}
                </div>
            )}

            {/* Action Buttons (Mobile / Visual Cues) */}
            <div className="absolute bottom-8 right-8 z-40 flex flex-col items-end gap-4">
                {/* Vault Hint */}
                {gameState.mapObjects.some(o => o.type === EntityType.WINDOW && distance(gameState.player, o) < 60) && (
                     <div className="bg-slate-800/80 p-2 rounded border border-white text-xs animate-bounce">
                         PRESS [SPACE] TO VAULT
                     </div>
                )}
            
                <div className="flex gap-2">
                     <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-slate-600 flex items-center justify-center opacity-50">
                         <Footprints />
                     </div>
                     <div className="w-20 h-20 rounded-full bg-slate-800 border-2 border-white flex items-center justify-center shadow-lg active:scale-95 transition-transform">
                         <span className="font-bold">USE</span>
                     </div>
                </div>
            </div>

            {/* Quick Chat */}
            <div className="absolute bottom-8 left-8 z-40 w-64">
                <div className="bg-black/60 rounded-lg p-2 mb-2 min-h-[100px] flex flex-col justify-end backdrop-blur-sm">
                    {chatLog.map((msg, i) => (
                        <div key={msg.time + i} className="text-sm mb-1 animate-fade-in-up">
                            <span className="font-bold text-yellow-500">{msg.sender}:</span> <span className="text-white">{msg.text}</span>
                        </div>
                    ))}
                </div>
                <div className="flex flex-wrap gap-2">
                    {QUICK_MESSAGES.map((msg, i) => (
                        <button 
                            key={i}
                            onClick={() => sendQuickMsg(msg)}
                            className="bg-slate-700 hover:bg-slate-600 text-xs text-white px-2 py-1 rounded border border-slate-500"
                        >
                            {msg}
                        </button>
                    ))}
                </div>
            </div>

            {/* Heartbeat Audio Cue (Visual Fallback mostly, but conceptual) */}
            {gameState.heartbeatIntensity > 0 && (
                <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-2">
                    <Activity className={`text-red-500 ${gameState.heartbeatIntensity > 0.5 ? 'animate-bounce' : 'animate-pulse'}`} />
                    <span className="text-red-500 text-xs font-bold tracking-widest">HUNTER NEARBY</span>
                </div>
            )}
          </>
      )}
    </div>
  );
}