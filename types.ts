export enum EntityType {
    PLAYER = 'PLAYER',
    BOT_SURVIVOR = 'BOT_SURVIVOR',
    HUNTER = 'HUNTER',
    CIPHER = 'CIPHER',
    CHAIR = 'CHAIR',
    EXIT_GATE = 'EXIT_GATE',
    WALL = 'WALL',
    WINDOW = 'WINDOW',
    PALLET = 'PALLET'
  }
  
  export enum GameStatus {
    MENU = 'MENU',
    PLAYING = 'PLAYING',
    ESCAPED = 'ESCAPED',
    DIED = 'DIED'
  }
  
  export interface Position {
    x: number;
    y: number;
  }
  
  export interface Entity {
    id: string;
    type: EntityType;
    x: number;
    y: number;
    width: number;
    height: number;
    color?: string;
    rotation?: number; // in degrees
  }
  
  export interface Character extends Entity {
    health: number; // 2 = healthy, 1 = injured, 0 = down
    state: 'idle' | 'running' | 'decoding' | 'chaired' | 'rescuing' | 'attacking' | 'kiting';
    speed: number;
    isChaired?: boolean;
    chairTimer?: number;
    targetId?: string | null; // For AI
  }
  
  export interface Cipher extends Entity {
    progress: number; // 0 to 100
    isCompleted: boolean;
  }
  
  export interface GameState {
    status: GameStatus;
    player: Character;
    survivors: Character[]; // Bots
    hunter: Character;
    ciphers: Cipher[];
    mapObjects: Entity[]; // Walls, Windows
    ciphersCompleted: number;
    gateOpen: boolean;
    heartbeatIntensity: number; // 0 (none) to 1 (max)
    calibration: {
      active: boolean;
      progress: number; // 0-100 needle position
      targetStart: number;
      targetEnd: number;
      success: boolean | null;
    } | null;
  }
  
  export interface ChatMessage {
    sender: string;
    text: string;
    time: number;
  }