import { useEffect, useRef, useState } from 'react';
import useGameStore from '../store/gameStore';

interface AudioManagerProps {
  isGameStarted: boolean;
}

export function AudioManager({ isGameStarted }: AudioManagerProps) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const backgroundMusicRef = useRef<{ source: AudioBufferSourceNode | null; gainNode: GainNode | null; buffer: AudioBuffer | null }>({ source: null, gainNode: null, buffer: null });
  const [audioInitialized, setAudioInitialized] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const { isGameOver, isPaused } = useGameStore();

  // Initialise le contexte audio et génère la musique synthwave
  useEffect(() => {
    if (isGameStarted && !audioInitialized) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      createBackgroundMusic();
      setAudioInitialized(true);
    }
  }, [isGameStarted, audioInitialized]);
  // Gère la pause/reprise de la musique selon l'état du jeu
  useEffect(() => {
    if (audioInitialized && audioContextRef.current) {
      if (isGameOver || isPaused) {
        stopBackgroundMusic();
      } else if (isGameStarted && !isPlaying) {
        startBackgroundMusic();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGameOver, isPaused, isGameStarted, audioInitialized, isPlaying]);

  const startBackgroundMusic = () => {
    if (!audioContextRef.current || !backgroundMusicRef.current.buffer || isPlaying) return;

    try {
      const source = audioContextRef.current.createBufferSource();
      const gainNode = audioContextRef.current.createGain();

      source.buffer = backgroundMusicRef.current.buffer;
      source.loop = true;
      gainNode.gain.value = 0.3;

      source.connect(gainNode);
      gainNode.connect(audioContextRef.current.destination);

      backgroundMusicRef.current.source = source;
      backgroundMusicRef.current.gainNode = gainNode;

      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().then(() => {
          source.start(0);
          setIsPlaying(true);
        });
      } else {
        source.start(0);
        setIsPlaying(true);
      }
    } catch (error) {
      console.warn('Failed to start background music:', error);
    }
  };

  const stopBackgroundMusic = () => {
    if (backgroundMusicRef.current.source && isPlaying) {
      try {
        backgroundMusicRef.current.source.stop();
        backgroundMusicRef.current.source = null;
        setIsPlaying(false);
      } catch (error) {
        console.warn('Failed to stop background music:', error);
      }
    }
  };

  const createBackgroundMusic = () => {
    if (!audioContextRef.current) return;

    const audioContext = audioContextRef.current;
    
    // Génère une musique rythmée énergique style Geometry Dash
    const createSynthTrack = () => {
      const duration = 16; // Boucle de 16 secondes pour plus d'énergie
      const sampleRate = audioContext.sampleRate;
      const length = duration * sampleRate;
      const buffer = audioContext.createBuffer(2, length, sampleRate);
      const bpm = 140; // BPM rapide style Geometry Dash
      const beatDuration = 60 / bpm;
      
      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        
        for (let i = 0; i < length; i++) {
          const time = i / sampleRate;
          const beat = Math.floor(time / beatDuration) % 16;
          const beatPhase = (time % beatDuration) / beatDuration;
          
          // Kick drum sur chaque temps
          const kickEnv = Math.exp(-beatPhase * 20);
          const kick = Math.sin(time * 60 * 2 * Math.PI) * kickEnv * 0.4;
          
          // Snare sur temps 4, 8, 12, 16
          const snareHit = (beat % 4 === 3) ? 1 : 0;
          const snareEnv = Math.exp(-beatPhase * 15);
          const snare = (Math.random() - 0.5) * snareHit * snareEnv * 0.2;
          
          // Hi-hats en croches
          const hihatHit = Math.sin(time * bpm / 30 * Math.PI) > 0.7 ? 1 : 0;
          const hihatEnv = Math.exp(-beatPhase * 40);
          const hihat = (Math.random() - 0.5) * hihatHit * hihatEnv * 0.1;
          
          // Ligne de basse motrice avec pattern A-A-D-A-C-A-D-E
          const bassNote = [220, 220, 293, 220, 261, 220, 293, 329][beat % 8];
          const bassEnv = Math.sin(beatPhase * Math.PI);
          const bass = Math.sin(time * bassNote * 2 * Math.PI) * bassEnv * 0.3;
          
          // Lead synth énergique avec progression d'accords A-B-C-D
          const chordRoot = [440, 493, 523, 587][Math.floor(beat / 4)];
          const lead1 = Math.sin(time * chordRoot * 2 * Math.PI) * 0.15;
          const lead2 = Math.sin(time * (chordRoot * 1.25) * 2 * Math.PI) * 0.1;
          const lead3 = Math.sin(time * (chordRoot * 1.5) * 2 * Math.PI) * 0.08;
          
          // Arpèges rapides en doubles croches pour l'énergie
          const arpSpeed = 16;
          const arpIndex = Math.floor((time * arpSpeed) % 4);
          const arpFreqs = [chordRoot, chordRoot * 1.25, chordRoot * 1.5, chordRoot * 2];
          const arpEnv = Math.sin(((time * arpSpeed) % 1) * Math.PI) * 0.5 + 0.5;
          const arp = Math.sin(time * arpFreqs[arpIndex] * 2 * Math.PI) * arpEnv * 0.12;
          
          let sample = kick + snare + hihat + bass + lead1 + lead2 + lead3 + arp;
          
          // Distortion douce pour le son électronique
          if (Math.abs(sample) > 0.7) {
            sample = sample > 0 ? 0.7 + (sample - 0.7) * 0.3 : -0.7 + (sample + 0.7) * 0.3;
          }
          
          // Effet de compression side-chain (baisse de volume avec le kick)
          const compression = 1 - (kickEnv * 0.3);
          sample *= compression;
          
          channelData[i] = sample * 0.5;
        }
      }
      
      return buffer;
    };

    const buffer = createSynthTrack();
    backgroundMusicRef.current.buffer = buffer;
  };

  return null;
}

// Contexte audio partagé pour les effets sonores
let sharedAudioContext: AudioContext | null = null;

// Limitation des sons pour éviter la surcharge audio
const soundThrottles: { [key: string]: number } = {};
const SOUND_THROTTLE_MS = 50;

const getSharedAudioContext = (): AudioContext => {
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return sharedAudioContext;
};

const safePlaySound = (createBuffer: (audioContext: AudioContext) => AudioBuffer, volume: number = 0.5, soundKey?: string) => {
  // Limite la fréquence des sons pour éviter la surcharge
  if (soundKey) {
    const now = Date.now();
    const lastPlayed = soundThrottles[soundKey] || 0;
    if (now - lastPlayed < SOUND_THROTTLE_MS) {
      return;
    }
    soundThrottles[soundKey] = now;
  }
  try {
    const audioContext = getSharedAudioContext();
    const buffer = createBuffer(audioContext);
    const source = audioContext.createBufferSource();
    const gainNode = audioContext.createGain();
    
    source.buffer = buffer;
    gainNode.gain.value = volume;
    
    source.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    if (audioContext.state === 'suspended') {
      audioContext.resume().then(() => {
        source.start(0);
      }).catch(() => {});
    } else {
      source.start(0);
    }
  } catch (error) {
    // Ignore les erreurs audio et recrée le contexte si nécessaire
    if (sharedAudioContext) {
      try {
        sharedAudioContext.close();
      } catch {}
      sharedAudioContext = null;
    }
  }
};

// Configuration des sons par type d'arme - facilement extensible pour nouvelles armes
const weaponAudioConfig = {
  pistol: {
    duration: 0.25,
    frequency: { start: 1000, end: 300 },
    volume: 0.5,
    characteristics: 'sharp_laser',
    decay: 10,
    description: 'Son aigu et précis'
  },
  shotgun: {
    duration: 0.7,
    frequency: { start: 350, end: 40 },
    volume: 0.9,
    characteristics: 'deep_boom',
    decay: 3,
    description: 'Son grave et puissant avec réverbération'
  }
  // Facile d'ajouter de nouvelles armes :
  // machinegun: { duration: 0.15, frequency: { start: 600, end: 150 }, volume: 0.6, characteristics: 'rapid_burst', decay: 12 }
  // sniper: { duration: 0.8, frequency: { start: 1200, end: 100 }, volume: 1.0, characteristics: 'thunder_crack', decay: 2 }
};

// Fonction générique pour jouer le son d'une arme
export const playWeaponSound = (weaponType: 'pistol' | 'shotgun' = 'pistol') => {
  const config = weaponAudioConfig[weaponType];
  
  safePlaySound((audioContext) => {
    const duration = config.duration;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const decay = Math.exp(-time * config.decay);
      
      if (config.characteristics === 'sharp_laser') {
        // Son aigu et précis du pistolet
        const frequency = config.frequency.start - time * (config.frequency.start - config.frequency.end);
        const sample = Math.sin(time * frequency * 2 * Math.PI) * decay * 0.4;
        const noise = (Math.random() - 0.5) * 0.1 * decay;
        
        channelData[i] = (sample + noise) * config.volume;
        
      } else if (config.characteristics === 'deep_boom') {
        // Son grave et puissant du fusil à pompe
        const frequency = config.frequency.start - time * (config.frequency.start - config.frequency.end);
        
        // Composante principale grave
        const mainWave = Math.sin(time * frequency * 2 * Math.PI) * decay * 0.6;
        
        // Harmonique pour la richesse sonore
        const harmonic = Math.sin(time * (frequency * 2.5) * 2 * Math.PI) * decay * 0.3;
        
        // Explosion initiale
        const explosion = Math.exp(-time * 25) * (Math.random() - 0.5) * 0.8;
        
        // Basse profonde pour l'impact
        const bass = Math.sin(time * (frequency * 0.5) * 2 * Math.PI) * decay * 0.7;
        
        // Réverbération métallique
        const metallic = Math.sin(time * (frequency * 3.2) * 2 * Math.PI) * decay * 0.2 * Math.sin(time * 60);
        
        let sample = mainWave + harmonic + explosion + bass + metallic;
        
        // Saturation douce pour l'agressivité
        if (Math.abs(sample) > 0.8) {
          sample = sample > 0 ? 0.8 + (sample - 0.8) * 0.4 : -0.8 + (sample + 0.8) * 0.4;
        }
        
        channelData[i] = sample * config.volume;
      }
    }
    
    return buffer;
  }, config.volume, `weapon_${weaponType}`);
};

// Fonction legacy pour compatibilité
export const playShootSound = () => {
  playWeaponSound('pistol');
};

export const playDebrisSound = () => {
  safePlaySound((audioContext) => {
    const duration = 0.5;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const decay = Math.exp(-time * 5);
      
      // Son métallique avec deux fréquences oscillantes
      const freq1 = 200 + Math.sin(time * 100) * 50;
      const freq2 = 800 + Math.sin(time * 80) * 200;
      
      const sample1 = Math.sin(time * freq1 * 2 * Math.PI) * 0.4;
      const sample2 = Math.sin(time * freq2 * 2 * Math.PI) * 0.2;
      
      const noise = (Math.random() - 0.5) * 0.6 * decay;
      
      channelData[i] = (sample1 + sample2 + noise) * decay * 0.4;
    }
    
    return buffer;
  }, 0.6);
};

export const playTileBuildSound = () => {
  safePlaySound((audioContext) => {
    const duration = 0.15;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const decay = Math.exp(-time * 12);
      
      // Son de construction rapide avec fréquence montante
      const frequency = 600 + time * 200;
      const sample = Math.sin(time * frequency * 2 * Math.PI) * decay * 0.2;
      
      const click = Math.exp(-time * 50) * 0.1;
      
      channelData[i] = (sample + click) * 0.6;
    }
    
    return buffer;
  }, 0.3, 'tile');
};

export const playObstacleBuildSound = () => {
  safePlaySound((audioContext) => {
    const duration = 0.25;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const decay = Math.exp(-time * 8);
      
      // Son de construction plus grave
      const frequency = 300 + time * 150;
      const sample = Math.sin(time * frequency * 2 * Math.PI) * decay * 0.3;
      
      const noise = (Math.random() - 0.5) * 0.15 * decay;
      
      channelData[i] = (sample + noise) * 0.7;
    }
    
    return buffer;
  }, 0.4, 'obstacle');
};

export const playWaveStartSound = () => {
  safePlaySound((audioContext) => {
    const duration = 1.5;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const envelope = Math.sin(time * Math.PI / duration);
      
      // Accord dramatique montant de La vers Do
      const root = 220 + time * 100;
      const third = root * 1.25;
      const fifth = root * 1.5;
      
      const chord = Math.sin(time * root * 2 * Math.PI) * 0.4 +
                   Math.sin(time * third * 2 * Math.PI) * 0.3 +
                   Math.sin(time * fifth * 2 * Math.PI) * 0.2;
      
      const sweep = Math.sin(time * (440 + time * 880) * 2 * Math.PI) * 0.2;
      
      channelData[i] = (chord + sweep) * envelope * 0.6;
    }
    
    return buffer;
  }, 0.7);
};

export const playPlayerDamageSound = () => {
  safePlaySound((audioContext) => {
    const duration = 0.4;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const decay = Math.exp(-time * 6);
      
      // Son de douleur - balayage descendant de 400Hz à 100Hz
      const frequency = 400 - time * 300;
      const distortion = Math.sin(time * frequency * 2 * Math.PI) * decay;
      
      const noise = (Math.random() - 0.5) * 0.4 * decay;
      
      // Basse sub pour l'impact
      const bass = Math.sin(time * 60 * 2 * Math.PI) * Math.exp(-time * 20) * 0.6;
      
      channelData[i] = (distortion * 0.5 + noise + bass) * 0.8;
    }
    
    return buffer;
  }, 0.6, 'damage');
};

export const playGameOverSound = () => {
  safePlaySound((audioContext) => {
    const duration = 2.5;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      
      if (time < 1.0) {
        // Première partie : accord dramatique descendant
        const envelope = Math.exp(-time * 2);
        const fallRate = time * 200;
        
        const root = 440 - fallRate;
        const third = (440 - fallRate) * 0.8;
        const fifth = (440 - fallRate) * 0.6;
        
        const chord = Math.sin(time * root * 2 * Math.PI) * 0.4 +
                     Math.sin(time * third * 2 * Math.PI) * 0.3 +
                     Math.sin(time * fifth * 2 * Math.PI) * 0.2;
        
        channelData[i] = chord * envelope * 0.8;
      } else {
        // Seconde partie : bourdonnement grave final
        const droneTime = time - 1.0;
        const droneEnvelope = Math.exp(-droneTime * 1.5);
        const drone = Math.sin(droneTime * 110 * 2 * Math.PI) * droneEnvelope * 0.6;
        
        channelData[i] = drone;
      }
    }
    
    return buffer;
  }, 0.8);
};

export const playTeleportSound = () => {
  safePlaySound((audioContext) => {
    const duration = 0.8;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      
      if (time < 0.3) {
        // Première partie : charge/accumulation avec fréquence montante
        const envelope = Math.sin(time * Math.PI / 0.3);
        const frequency = 200 + time * 1200; // Montée rapide de 200Hz à 1400Hz
        const wobble = Math.sin(time * 40 * Math.PI) * 30;
        
        const charge = Math.sin(time * (frequency + wobble) * 2 * Math.PI) * envelope * 0.7;
        
        const glitch = (Math.random() - 0.5) * 0.3 * envelope;
        
        channelData[i] = (charge + glitch) * 0.8;
      } else {
        // Seconde partie : "whoosh" de téléportation avec queue réverbérante
        const teleportTime = time - 0.3;
        const envelope = Math.exp(-teleportTime * 6);
        
        // Balayage de fréquence dramatique descendant
        const frequency = 1400 - teleportTime * 1200;
        const sweep = Math.sin(teleportTime * frequency * 2 * Math.PI) * envelope * 0.9;
        
        const harmonic = Math.sin(teleportTime * (frequency * 1.5) * 2 * Math.PI) * envelope * 0.4;
        
        // Queue éthérée avec effet chorus
        const chorus = Math.sin(teleportTime * (frequency * 0.6) * 2 * Math.PI) * envelope * 0.5;
        
        channelData[i] = (sweep + harmonic + chorus);
      }
    }
    
    return buffer;
  }, 0.8);
};