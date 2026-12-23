import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ArcadeProvider } from './components/ArcadeContext';
import Home from './pages/Home';

const SudokuPage = React.lazy(() => import('./pages/SudokuPage'));
const MinesweeperPage = React.lazy(() => import('./pages/MinesweeperPage'));
const Game2048Page = React.lazy(() => import('./pages/Game2048Page'));
const WordlePage = React.lazy(() => import('./pages/WordlePage'));
const TetrisPage = React.lazy(() => import('./pages/TetrisPage'));
const NonogramPage = React.lazy(() => import('./pages/NonogramPage'));
const SnakePage = React.lazy(() => import('./pages/SnakePage'));

function GameFallback() {
  return (
    <div className="crt-loading">
      <div className="crt-loading-text">
        LOADING CABINET<span className="crt-blink">_</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ArcadeProvider>
      <div className="app-root">
        <div className="crt-overlay" aria-hidden="true" />
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Suspense fallback={<GameFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/sudoku" element={<SudokuPage />} />
              <Route path="/minesweeper" element={<MinesweeperPage />} />
              <Route path="/2048" element={<Game2048Page />} />
              <Route path="/wordle" element={<WordlePage />} />
              <Route path="/tetris" element={<TetrisPage />} />
              <Route path="/nonogram" element={<NonogramPage />} />
              <Route path="/snake" element={<SnakePage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </div>
    </ArcadeProvider>
  );
}
