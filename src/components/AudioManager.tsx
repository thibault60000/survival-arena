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

  // Initialize audio context and background music
  useEffect(() => {
    if (isGameStarted && !audioInitialized) {
      // Initialize AudioContext
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create background music using Web Audio API for a neon synthwave vibe
      createBackgroundMusic();
      setAudioInitialized(true);
    }
  }, [isGameStarted, audioInitialized]);

  // Handle game state changes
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
    
    // Create energetic rhythmic music like Geometry Dash
    const createSynthTrack = () => {
      const duration = 16; // 16 seconds loop for more energy
      const sampleRate = audioContext.sampleRate;
      const length = duration * sampleRate;
      const buffer = audioContext.createBuffer(2, length, sampleRate);
      const bpm = 140; // Fast BPM like Geometry Dash
      const beatDuration = 60 / bpm;
      
      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        
        for (let i = 0; i < length; i++) {
          const time = i / sampleRate;
          const beat = Math.floor(time / beatDuration) % 16; // 16-beat pattern
          const beatPhase = (time % beatDuration) / beatDuration;
          
          // Kick drum (every beat)
          const kickEnv = Math.exp(-beatPhase * 20);
          const kick = Math.sin(time * 60 * 2 * Math.PI) * kickEnv * 0.4;
          
          // Snare (beats 4, 8, 12, 16)
          const snareHit = (beat % 4 === 3) ? 1 : 0;
          const snareEnv = Math.exp(-beatPhase * 15);
          const snare = (Math.random() - 0.5) * snareHit * snareEnv * 0.2;
          
          // Hi-hats (8th notes)
          const hihatHit = Math.sin(time * bpm / 30 * Math.PI) > 0.7 ? 1 : 0;
          const hihatEnv = Math.exp(-beatPhase * 40);
          const hihat = (Math.random() - 0.5) * hihatHit * hihatEnv * 0.1;
          
          // Driving bass line
          const bassNote = [220, 220, 293, 220, 261, 220, 293, 329][beat % 8]; // A-A-D-A-C-A-D-E pattern
          const bassEnv = Math.sin(beatPhase * Math.PI);
          const bass = Math.sin(time * bassNote * 2 * Math.PI) * bassEnv * 0.3;
          
          // Energetic lead synth with chord progression
          const chordRoot = [440, 493, 523, 587][Math.floor(beat / 4)]; // A-B-C-D progression
          const lead1 = Math.sin(time * chordRoot * 2 * Math.PI) * 0.15;
          const lead2 = Math.sin(time * (chordRoot * 1.25) * 2 * Math.PI) * 0.1; // Third
          const lead3 = Math.sin(time * (chordRoot * 1.5) * 2 * Math.PI) * 0.08; // Fifth
          
          // Fast arpeggios for energy
          const arpSpeed = 16; // 16th notes
          const arpIndex = Math.floor((time * arpSpeed) % 4);
          const arpFreqs = [chordRoot, chordRoot * 1.25, chordRoot * 1.5, chordRoot * 2];
          const arpEnv = Math.sin(((time * arpSpeed) % 1) * Math.PI) * 0.5 + 0.5;
          const arp = Math.sin(time * arpFreqs[arpIndex] * 2 * Math.PI) * arpEnv * 0.12;
          
          // Add some distortion for that electronic feel
          let sample = kick + snare + hihat + bass + lead1 + lead2 + lead3 + arp;
          
          // Soft distortion
          if (Math.abs(sample) > 0.7) {
            sample = sample > 0 ? 0.7 + (sample - 0.7) * 0.3 : -0.7 + (sample + 0.7) * 0.3;
          }
          
          // Side-chain compression effect (volume dips with kick)
          const compression = 1 - (kickEnv * 0.3);
          sample *= compression;
          
          channelData[i] = sample * 0.5; // Overall volume
        }
      }
      
      return buffer;
    };

    // Create and store the buffer for reuse
    const buffer = createSynthTrack();
    backgroundMusicRef.current.buffer = buffer;
  };

  return null; // This component doesn't render anything
}

// Shared audio context for sound effects
let sharedAudioContext: AudioContext | null = null;

// Sound throttling to prevent audio overload
const soundThrottles: { [key: string]: number } = {};
const SOUND_THROTTLE_MS = 50; // Minimum time between same sounds

const getSharedAudioContext = (): AudioContext => {
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return sharedAudioContext;
};

const safePlaySound = (createBuffer: (audioContext: AudioContext) => AudioBuffer, volume: number = 0.5, soundKey?: string) => {
  // Throttle sounds to prevent overload
  if (soundKey) {
    const now = Date.now();
    const lastPlayed = soundThrottles[soundKey] || 0;
    if (now - lastPlayed < SOUND_THROTTLE_MS) {
      return; // Skip this sound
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
      }).catch(() => {
        // Ignore audio errors silently
      });
    } else {
      source.start(0);
    }
  } catch (error) {
    // Ignore audio errors and try to recreate context next time
    if (sharedAudioContext) {
      try {
        sharedAudioContext.close();
      } catch {}
      sharedAudioContext = null;
    }
  }
};

// Sound effect functions
export const playShootSound = () => {
  safePlaySound((audioContext) => {
    const duration = 0.3;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const decay = Math.exp(-time * 8); // Fast decay
      
      // Laser-like frequency sweep
      const frequency = 800 - time * 600; // Sweep down
      const sample = Math.sin(time * frequency * 2 * Math.PI) * decay * 0.3;
      
      // Add some noise for texture
      const noise = (Math.random() - 0.5) * 0.1 * decay;
      
      channelData[i] = sample + noise;
    }
    
    return buffer;
  }, 0.5);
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
      const decay = Math.exp(-time * 5); // Medium decay
      
      // Metallic clang sound
      const freq1 = 200 + Math.sin(time * 100) * 50;
      const freq2 = 800 + Math.sin(time * 80) * 200;
      
      const sample1 = Math.sin(time * freq1 * 2 * Math.PI) * 0.4;
      const sample2 = Math.sin(time * freq2 * 2 * Math.PI) * 0.2;
      
      // Heavy noise component for impact
      const noise = (Math.random() - 0.5) * 0.6 * decay;
      
      channelData[i] = (sample1 + sample2 + noise) * decay * 0.4;
    }
    
    return buffer;
  }, 0.6);
};

export const playTileBuildSound = () => {
  console.log('🔊 Playing tile build sound');
  safePlaySound((audioContext) => {
    const duration = 0.15;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const decay = Math.exp(-time * 12);
      
      // Quick chirp sound
      const frequency = 600 + time * 200; // Rising frequency
      const sample = Math.sin(time * frequency * 2 * Math.PI) * decay * 0.2;
      
      // Add some click
      const click = Math.exp(-time * 50) * 0.1;
      
      channelData[i] = (sample + click) * 0.6;
    }
    
    return buffer;
  }, 0.3, 'tile');
};

export const playObstacleBuildSound = () => {
  console.log('🔊 Playing obstacle build sound');
  safePlaySound((audioContext) => {
    const duration = 0.25;
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const decay = Math.exp(-time * 8);
      
      // Deeper building sound
      const frequency = 300 + time * 150;
      const sample = Math.sin(time * frequency * 2 * Math.PI) * decay * 0.3;
      
      // Add some construction noise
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
      const envelope = Math.sin(time * Math.PI / duration); // Bell curve
      
      // Rising dramatic chord
      const root = 220 + time * 100; // Rising from A to ~C
      const third = root * 1.25;
      const fifth = root * 1.5;
      
      const chord = Math.sin(time * root * 2 * Math.PI) * 0.4 +
                   Math.sin(time * third * 2 * Math.PI) * 0.3 +
                   Math.sin(time * fifth * 2 * Math.PI) * 0.2;
      
      // Add some sweep effect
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
      const decay = Math.exp(-time * 6); // Medium decay
      
      // Pain sound - harsh downward sweep
      const frequency = 400 - time * 300; // Sweep down from 400Hz to 100Hz
      const distortion = Math.sin(time * frequency * 2 * Math.PI) * decay;
      
      // Add harsh noise for impact feeling
      const noise = (Math.random() - 0.5) * 0.4 * decay;
      
      // Add sub-bass hit for impact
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
        // First part: Dramatic falling chord
        const envelope = Math.exp(-time * 2);
        const fallRate = time * 200; // Falling frequency
        
        const root = 440 - fallRate; // A falling to lower
        const third = (440 - fallRate) * 0.8; // Minor third, also falling
        const fifth = (440 - fallRate) * 0.6; // Fifth, falling
        
        const chord = Math.sin(time * root * 2 * Math.PI) * 0.4 +
                     Math.sin(time * third * 2 * Math.PI) * 0.3 +
                     Math.sin(time * fifth * 2 * Math.PI) * 0.2;
        
        channelData[i] = chord * envelope * 0.8;
      } else {
        // Second part: Final low drone
        const droneTime = time - 1.0;
        const droneEnvelope = Math.exp(-droneTime * 1.5);
        const drone = Math.sin(droneTime * 110 * 2 * Math.PI) * droneEnvelope * 0.6; // Low A
        
        channelData[i] = drone;
      }
    }
    
    return buffer;
  }, 0.8);
};

export const playTeleportSound = () => {
  safePlaySound((audioContext) => {
    const duration = 0.8; // Réduit de 1.2s à 0.8s
    const sampleRate = audioContext.sampleRate;
    const length = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, length, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      
      if (time < 0.3) { // Réduit de 0.6s à 0.3s
        // First part: Charging/build-up sound - rising frequency
        const envelope = Math.sin(time * Math.PI / 0.3); // Bell curve for first part
        const frequency = 200 + time * 1200; // Plus rapide: 200Hz to 1400Hz
        const wobble = Math.sin(time * 40 * Math.PI) * 30; // Wobble plus intense
        
        const charge = Math.sin(time * (frequency + wobble) * 2 * Math.PI) * envelope * 0.7;
        
        // Add some digital glitch noise
        const glitch = (Math.random() - 0.5) * 0.3 * envelope;
        
        channelData[i] = (charge + glitch) * 0.8;
      } else {
        // Second part: Teleport "whoosh" - frequency sweep with reverb-like tail
        const teleportTime = time - 0.3;
        const envelope = Math.exp(-teleportTime * 6); // Decay plus rapide
        
        // Dramatic frequency sweep down
        const frequency = 1400 - teleportTime * 1200; // Plus dramatique
        const sweep = Math.sin(teleportTime * frequency * 2 * Math.PI) * envelope * 0.9;
        
        // Add harmonic for richness
        const harmonic = Math.sin(teleportTime * (frequency * 1.5) * 2 * Math.PI) * envelope * 0.4;
        
        // Ethereal tail with chorus effect
        const chorus = Math.sin(teleportTime * (frequency * 0.6) * 2 * Math.PI) * envelope * 0.5;
        
        channelData[i] = (sweep + harmonic + chorus);
      }
    }
    
    return buffer;
  }, 0.8);
};