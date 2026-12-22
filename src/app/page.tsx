"use client";

import { useState } from 'react';
import AIAvatar from '@/components/AIAvatar';
import ChatInterface from '@/components/ChatInterface';
import { Sparkles, Code2 } from 'lucide-react';

export default function Home() {
  const [isDarkMode, setIsDarkMode] = useState(false);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  return (
    <main className={`min-h-screen flex flex-col md:flex-row overflow-hidden bg-gradient-premium relative ${isDarkMode ? 'dark' : ''}`}>
      {/* Background decoration elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      {/* Header/Nav */}
      <nav className="absolute top-0 w-full p-2 md:p-6 z-20 flex flex-row justify-between items-center pointer-events-none gap-2">
        {/* Left side: Title */}
        <div className="glass px-3 py-1.5 md:px-5 md:py-2.5 rounded-2xl pointer-events-auto shadow-xl border border-white/30 backdrop-blur-xl max-w-[75%] md:max-w-none">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden shadow-inner border-2 border-white shrink-0">
               <img src="/logo.jpg" alt="Logo" className="w-full h-full object-cover bg-white" />
            </div>
            <h1 className="text-sm md:text-2xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-700 dark:from-blue-400 dark:via-indigo-300 dark:to-purple-300 truncate">
              Maharshi Sandipani School AI
            </h1>
          </div>
        </div>

        {/* Right side: Credits and Theme */}
        <div className="flex items-center gap-2 md:gap-4 pointer-events-auto shrink-0">
          <div className="hidden md:flex glass px-5 py-2.5 rounded-2xl shadow-xl border border-white/30 backdrop-blur-xl flex-col items-end transform transition-transform hover:scale-[1.02]">
             <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-300">
                <Sparkles size={14} className="animate-pulse" />
                <span className="text-xs md:text-sm font-bold tracking-wide">Powered by: BetaVision-AI</span>
             </div>
             <div className="flex items-center gap-1.5 mt-1 text-indigo-900/60 dark:text-indigo-200/60">
                <Code2 size={12} />
                <span className="text-[10px] md:text-[11px] font-semibold tracking-wider">Enterprise AI Solutions, Engineered by IITian Minds.</span>
             </div>
          </div>
          
          <button onClick={toggleTheme} className="glass p-2 md:p-4 rounded-2xl hover:bg-white/40 transition shadow-xl border border-white/30 flex items-center justify-center">
            {isDarkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </nav>

      {/* Left side: AI Avatar */}
      <section className="w-full md:w-[35%] h-[28vh] md:h-screen relative z-10 flex flex-col justify-center items-center p-2 pt-16 md:p-8 md:pt-28 pb-0 md:pb-8">
        <div className="h-full aspect-[2/3] md:w-full md:h-auto md:max-w-sm relative mx-auto rounded-3xl shadow-2xl border-4 border-white/40 overflow-hidden">
          <AIAvatar />
        </div>
      </section>

      {/* Right side: Chat Interface */}
      <section className="w-full md:w-[65%] h-[72vh] md:h-screen p-3 md:p-8 md:pl-2 z-10 flex flex-col justify-center pb-4 pt-2 md:pt-28">
        <div className="glass w-full h-full rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-white/40 bg-white/50 dark:bg-black/50 backdrop-blur-2xl transition-all duration-300 hover:shadow-blue-500/20">
          <ChatInterface />
        </div>
      </section>
    </main>
  );
}
