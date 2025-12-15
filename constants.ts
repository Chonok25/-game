import { EntityType } from "./types";

export const MAP_SIZE = { width: 2000, height: 2000 };
export const VIEWPORT_SIZE = { width: window.innerWidth, height: window.innerHeight };

// Game Balance
export const SURVIVOR_SPEED = 5;
export const HUNTER_SPEED = 5.8; // Slightly faster
export const RUN_SPEED_MULTIPLIER = 1.5;
export const INTERACTION_RADIUS = 80;
export const HUNTER_ATTACK_RANGE = 90;
export const TERROR_RADIUS = 400; // Heartbeat start
export const RED_LIGHT_RADIUS = 200;

export const CIPHERS_NEEDED = 3; // Simplified for shorter web play
export const DECODE_RATE = 0.15; // Progress per tick
export const CHAIR_TIME_LIMIT = 3000; // Ticks until elimination

// Visual sizes
export const CHAR_SIZE = 40;
export const CIPHER_SIZE = 60;
export const TILE_SIZE = 100;

// Calibration
export const CALIBRATION_CHANCE = 0.005; // Chance per tick
export const CALIBRATION_SPEED = 2; // Needle speed

// Map Generation Helpers
export const INITIAL_GAME_STATE = {
  ciphersCompleted: 0,
  gateOpen: false,
};

// Quick Chat Messages
export const QUICK_MESSAGES = [
  "The Hunter is near me!",
  "Focus on decoding!",
  "Help me!",
  "The Hunter has changed target!",
  "Thank you!",
  "Get out of there!"
];