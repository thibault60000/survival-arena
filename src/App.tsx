import React, { useState } from 'react';
import { Game } from './components/Game';
import { MainMenu } from './components/MainMenu';
import './App.css';

function App() {
  const [gameStarted, setGameStarted] = useState(false);

  return (
    <div className="App">
      {!gameStarted ? (
        <MainMenu onStart={() => setGameStarted(true)} />
      ) : (
        <Game />
      )}
    </div>
  );
}

export default App;
