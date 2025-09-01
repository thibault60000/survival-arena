import React from 'react';
import { Html } from '@react-three/drei';

interface HealthBarProps {
  health: number;
  maxHealth: number;
  position?: [number, number, number];
}

export function HealthBar({ health, maxHealth, position = [0, 1.8, 0] }: HealthBarProps) {
  const healthPercentage = (health / maxHealth) * 100;

  return (
    <Html
      position={position}
      center
      distanceFactor={10}
      style={{
        pointerEvents: 'none',
        userSelect: 'none'
      }}
    >
      <div
        style={{
          width: '80px',
          padding: '2px',
          background: '#0a0a0a',
          border: '2px solid #0a0a0a'
        }}
      >
        <div
          style={{
            height: '8px',
            background: '#333',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              width: `${healthPercentage}%`,
              height: '100%',
              background: healthPercentage > 50 ? '#00ff88' : 
                         healthPercentage > 25 ? '#ffff00' : '#ff0066',
              transition: 'width 0.3s',
              position: 'relative'
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(0,0,0,0.1) 4px, rgba(0,0,0,0.1) 8px)'
              }}
            />
          </div>
        </div>
        <div
          style={{
            fontSize: '10px',
            color: '#ffffff',
            textAlign: 'center' as const,
            fontWeight: 'bold',
            marginTop: '2px',
            fontFamily: 'Space Grotesk, monospace',
            textShadow: '1px 1px 0 rgba(0,0,0,0.5)'
          }}
        >
          {Math.floor(health)}/{maxHealth}
        </div>
      </div>
    </Html>
  );
}