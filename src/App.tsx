import React, { useState } from 'react';
import { Game } from './components/Game';
import { MainMenu } from './components/MainMenu';
import { AudioManager } from './components/AudioManager';
import useGameStore from './store/gameStore';
import './App.css';

function App() {
  const [gameStarted, setGameStarted] = useState(false);
  const { setDebugMode } = useGameStore();

  const handleStart = () => {
    setDebugMode(false);
    setGameStarted(true);
  };

  const handleDebugStart = () => {
    setDebugMode(true);
    setGameStarted(true);
  };

  return (
    <div className="App">
      <AudioManager isGameStarted={gameStarted} />
      {!gameStarted ? (
        <MainMenu onStart={handleStart} onDebugStart={handleDebugStart} />
      ) : (
        <Game />
      )}
    </div>
  );
}

export default App;
