import React from 'react';
import { StudioProvider, useStudio } from './context/StudioContext';
import { Navbar } from './components/Navbar';
import { BottomNavBar } from './components/BottomNavBar';
import { PublishModal } from './components/PublishModal';
import { McpModal } from './components/McpModal';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { CanvasPage } from './pages/CanvasPage';
import { ScratchPage } from './pages/ScratchPage';
import { BlockPage } from './pages/BlockPage';

const StudioShell: React.FC = () => {
  const { activePage } = useStudio();

  return (
    <div className="min-h-screen bg-transparent text-[#162033] flex flex-col pb-24">
      <Navbar />
      <div className="flex-1">
        {activePage === 'home' && <HomePage />}
        {activePage === 'canvas' && <CanvasPage />}
        {activePage === 'scratch' && <ScratchPage />}
        {activePage === 'block' && <BlockPage />}
      </div>
      {activePage !== 'canvas' && (
        <footer className="glass-header mt-auto border-t py-5 text-center text-xs text-slate-600">
          StudioCrea · Studio créatif 2D, Scratch, HTML/CSS/JS &amp; 3D
        </footer>
      )}
      <BottomNavBar />
      <PublishModal />
      <McpModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <StudioProvider>
      <StudioShell />
    </StudioProvider>
  );
}
