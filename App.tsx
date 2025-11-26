import React, { useState, useEffect, useRef } from 'react';
import { audioEngine } from './services/audioEngine';
import { TempoState, SimulationLog } from './types';
import Visualizer from './components/Visualizer';

// --- Icons ---
const IconMusic = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>;
const IconSettings = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
const IconRun = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>;
const IconActivity = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>;
const IconTrending = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>;
const IconZap = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
const IconBack = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>;
const IconArrowUp = () => <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>;
const IconArrowDown = () => <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>;
const IconCheck = () => <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;

// --- Components ---

const Sparkline = ({ color }: { color: string }) => {
    const points = Array.from({ length: 20 }, (_, i) => {
        const x = (i / 19) * 100;
        const y = 50 + Math.sin(i * 0.8) * 30 + (Math.random() * 20 - 10);
        return `${x},${Math.min(90, Math.max(10, y))}`;
    }).join(' ');

    return (
        <svg viewBox="0 0 100 100" className="w-full h-8 opacity-60 overflow-visible" preserveAspectRatio="none">
            <polyline points={points} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
    );
};

// "Matrix" style text scrambler for high-tech feel
const ScrambleTitle = ({ text, color }: { text: string, color: string }) => {
  const [display, setDisplay] = useState(text);
  
  useEffect(() => {
    let iteration = 0;
    const interval = setInterval(() => {
      setDisplay(prev => 
        text.split("")
          .map((letter, index) => {
            if (index < iteration) return text[index];
            return "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[Math.floor(Math.random() * 36)];
          })
          .join("")
      );
      if (iteration >= text.length) clearInterval(interval);
      iteration += 1/2; // Speed of decode
    }, 30);
    return () => clearInterval(interval);
  }, [text]);

  return (
    <h2 className="text-3xl font-bold font-mono-tech leading-tight tracking-wide transition-all duration-300" style={{ color, textShadow: `0 0 20px ${color}60` }}>
      {display}
    </h2>
  );
};

const CoachView: React.FC<{ pace: number; isPlaying: boolean; onBack: () => void }> = ({ pace, isPlaying, onBack }) => {
    // Simulate derived stats
    const hr = Math.floor(60 + (pace * 7) + (Math.random() * 5));
    const cadence = Math.floor(pace > 0 ? 140 + (pace * 3) + (Math.random() * 2) : 0);
    const calories = Math.floor(pace * 12.5); // Mock total
    
    // Determine advice and visuals
    let advice = "Maintain Rhythm";
    let subAdvice = "You are in the optimal flow state.";
    let statusColor = "#34d399"; // Green
    let IndicatorIcon = IconCheck;
    let animClass = "animate-pulse"; // Gentle pulse for steady state

    if (pace === 0) {
        advice = "Ready to Start";
        subAdvice = "Begin moving to generate metrics.";
        statusColor = "#94a3b8"; // Slate
        IndicatorIcon = IconRun;
        animClass = "";
    } else if (cadence < 160) {
        advice = "Increase Cadence";
        subAdvice = "Shorten your stride to improve efficiency.";
        statusColor = "#fbbf24"; // Yellow
        IndicatorIcon = IconArrowUp;
        animClass = "animate-bounce"; // Bouncing arrow
    } else if (cadence > 185) {
        advice = "Reduce Frequency";
        subAdvice = "Your turnover is too high for this pace.";
        statusColor = "#f43f5e"; // Red
        IndicatorIcon = IconArrowDown;
        animClass = "animate-bounce"; // Bouncing arrow
    }

    // Thermometer calculations
    const thermoPercent = Math.min(100, Math.max(0, ((cadence - 120) / (200 - 120)) * 100));

    return (
        <div className="relative flex flex-col h-full w-full max-w-xl mx-auto pt-4 pb-8 animate-[fadeIn_0.3s_ease-out]">
            {/* Background Visualizer Layer */}
            <div className="absolute inset-0 z-0 opacity-20 pointer-events-none rounded-3xl overflow-hidden">
                <Visualizer isPlaying={isPlaying} color={statusColor} />
                <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/80"></div>
            </div>

            {/* Header */}
            <header className="relative z-10 flex items-center justify-between mb-8 px-2">
                <button 
                    onClick={onBack}
                    className="flex items-center gap-2 text-xs font-bold font-mono-tech uppercase tracking-widest text-slate-400 hover:text-white transition-colors"
                >
                    <IconBack />
                    <span>Back to Run</span>
                </button>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-teal-400 rounded-full animate-pulse shadow-[0_0_10px_#2dd4bf]"></div>
                    <span className="text-xl font-bold font-mono-tech italic">AI COACH</span>
                </div>
            </header>

            {/* Status Grid */}
            <div className="relative z-10 grid grid-cols-2 gap-4 mb-6">
                <div className="glass-panel p-4 rounded-xl flex flex-col justify-between relative overflow-hidden group">
                     <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-teal-500/10 to-transparent rounded-tr-xl"></div>
                     <div className="flex items-center gap-2 text-teal-400 mb-2">
                        <IconRun />
                        <span className="text-[10px] font-mono-tech uppercase tracking-widest">Speed</span>
                     </div>
                     <div>
                        <span className="text-2xl font-bold font-mono-tech">{pace.toFixed(1)}</span>
                        <span className="text-xs text-slate-500 ml-1">KM/H</span>
                     </div>
                </div>
                
                <div className="glass-panel p-4 rounded-xl flex flex-col justify-between relative overflow-hidden">
                     <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-rose-500/10 to-transparent rounded-tr-xl"></div>
                     <div className="flex items-center gap-2 text-rose-400 mb-2">
                        <IconActivity />
                        <span className="text-[10px] font-mono-tech uppercase tracking-widest">Heart Rate</span>
                     </div>
                     <div>
                        <span className="text-2xl font-bold font-mono-tech">{hr}</span>
                        <span className="text-xs text-slate-500 ml-1">BPM</span>
                     </div>
                </div>

                <div className="glass-panel p-4 rounded-xl flex flex-col justify-between relative overflow-hidden">
                     <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-indigo-500/10 to-transparent rounded-tr-xl"></div>
                     <div className="flex items-center gap-2 text-indigo-400 mb-2">
                        <IconTrending />
                        <span className="text-[10px] font-mono-tech uppercase tracking-widest">Cadence</span>
                     </div>
                     <div>
                        <span className="text-2xl font-bold font-mono-tech">{cadence}</span>
                        <span className="text-xs text-slate-500 ml-1">SPM</span>
                     </div>
                </div>

                <div className="glass-panel p-4 rounded-xl flex flex-col justify-between relative overflow-hidden">
                     <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-amber-500/10 to-transparent rounded-tr-xl"></div>
                     <div className="flex items-center gap-2 text-amber-400 mb-2">
                        <IconZap />
                        <span className="text-[10px] font-mono-tech uppercase tracking-widest">Burn</span>
                     </div>
                     <div>
                        <span className="text-2xl font-bold font-mono-tech">{calories}</span>
                        <span className="text-xs text-slate-500 ml-1">KCAL</span>
                     </div>
                </div>
            </div>

            {/* AI Advice & Thermometer */}
            <div className="relative z-10 flex-1 glass-panel rounded-2xl p-6 flex gap-6 overflow-hidden border border-white/5 shadow-2xl">
                {/* Background Grid */}
                <div className="absolute inset-0 opacity-10" 
                     style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
                </div>
                
                {/* Dynamic Border Glow */}
                <div className="absolute inset-0 opacity-20 transition-colors duration-500"
                     style={{ boxShadow: `inset 0 0 50px ${statusColor}` }}>
                </div>

                {/* Left: Advice */}
                <div className="flex-1 flex flex-col justify-center relative z-10">
                    <div className="mb-4 flex items-center gap-2">
                         <div className={`p-2 rounded-lg bg-white/5 border border-white/10 text-white ${animClass}`} style={{ color: statusColor }}>
                            <IndicatorIcon />
                         </div>
                         <div className="px-3 py-1 bg-white/5 rounded w-fit border border-white/10">
                            <span className="text-[10px] font-bold text-slate-300 font-mono-tech uppercase tracking-widest">Real-time Feedback</span>
                         </div>
                    </div>
                    
                    <ScrambleTitle text={advice} color={statusColor} />
                    
                    <p className="text-sm text-slate-400 leading-relaxed mt-2">{subAdvice}</p>
                    
                    <div className="mt-8 pt-6 border-t border-white/10">
                        <div className="flex justify-between items-end mb-2">
                            <span className="text-[10px] uppercase text-slate-500 font-mono-tech">Efficiency Trend</span>
                            <span className="text-[10px] font-bold text-teal-400 font-mono-tech">+12%</span>
                        </div>
                        <Sparkline color={statusColor} />
                    </div>
                </div>

                {/* Right: Rhythm Thermometer */}
                <div className="w-16 relative flex flex-col items-center justify-between py-2 z-10">
                    <div className="absolute inset-y-0 w-2 bg-slate-800 rounded-full overflow-hidden">
                        {/* Zones */}
                        <div className="absolute bottom-0 w-full h-[33%] bg-blue-500/30"></div>
                        <div className="absolute bottom-[33%] w-full h-[34%] bg-green-500/50 shadow-[0_0_15px_#22c55e] animate-pulse"></div>
                        <div className="absolute top-0 w-full h-[33%] bg-red-500/30"></div>
                    </div>

                    {/* Labels */}
                    <span className="text-[9px] font-mono-tech text-slate-500 uppercase rotate-[-90deg] origin-center absolute -right-6 top-4">High</span>
                    <span className="text-[9px] font-mono-tech text-green-400 uppercase rotate-[-90deg] origin-center absolute -right-6 top-1/2 -translate-y-1/2">Opt</span>
                    <span className="text-[9px] font-mono-tech text-slate-500 uppercase rotate-[-90deg] origin-center absolute -right-6 bottom-4">Low</span>

                    {/* Indicator */}
                    <div 
                        className="absolute left-1/2 -translate-x-1/2 w-8 h-2 bg-white rounded-full shadow-[0_0_10px_white] transition-all duration-700 ease-out flex items-center justify-start"
                        style={{ bottom: `${thermoPercent}%` }}
                    >
                         <div className="w-0 h-0 border-t-[4px] border-t-transparent border-b-[4px] border-b-transparent border-r-[6px] border-r-white absolute -left-2"></div>
                    </div>
                </div>
            </div>

            {/* Micro Strip Footer */}
            <div className="relative z-10 mt-6 flex justify-between gap-4">
                <div className="flex-1 glass-panel rounded-lg p-2 h-12 flex items-center justify-center relative overflow-hidden">
                     <span className="absolute top-1 left-2 text-[8px] text-slate-500 uppercase">HR Trend</span>
                     <Sparkline color="#f43f5e" />
                </div>
                <div className="flex-1 glass-panel rounded-lg p-2 h-12 flex items-center justify-center relative overflow-hidden">
                     <span className="absolute top-1 left-2 text-[8px] text-slate-500 uppercase">Pace Trend</span>
                     <Sparkline color="#2dd4bf" />
                </div>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [pace, setPace] = useState(5.0);
  const [logs, setLogs] = useState<SimulationLog[]>([]);
  const [showSettings, setShowSettings] = useState(true);
  const [view, setView] = useState<'RUN' | 'COACH'>('RUN');
  
  // Track loaded status
  const [tracksLoaded, setTracksLoaded] = useState({
    [TempoState.SLOW]: false,
    [TempoState.MEDIUM]: false,
    [TempoState.FAST]: false
  });

  const fileInputRefs = {
    [TempoState.SLOW]: useRef<HTMLInputElement>(null),
    [TempoState.MEDIUM]: useRef<HTMLInputElement>(null),
    [TempoState.FAST]: useRef<HTMLInputElement>(null),
  };

  useEffect(() => {
    audioEngine.setPace(pace);
    
    if (isPlaying) {
        if (pace === 7) addLog("ZONE SHIFT UP: MEDIUM", 'transition');
        if (pace === 12) addLog("ZONE SHIFT UP: FAST", 'transition');
        if (pace === 6.5) addLog("ZONE SHIFT DOWN: SLOW", 'transition');
    }
  }, [pace, isPlaying]);

  // Update theme CSS variable for slider/glows
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--theme-color', getThemeColor());
  }, [pace]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, tempo: TempoState) => {
    const file = e.target.files?.[0];
    if (!file) return;

    addLog(`UPLOADING ${tempo}...`, 'info');
    try {
        const arrayBuffer = await file.arrayBuffer();
        await audioEngine.loadTrack(tempo, arrayBuffer);
        
        setTracksLoaded(prev => ({ ...prev, [tempo]: true }));
        addLog(`SYNC COMPLETE: ${file.name}`, 'info');
    } catch (error) {
        addLog(`ERROR LOADING ${tempo}`, 'alert');
        console.error(error);
    }
  };

  const toggleSession = () => {
    if (isPlaying) {
      audioEngine.stop();
      setIsPlaying(false);
      addLog("SESSION HALTED", 'info');
    } else {
      const hasTracks = Object.values(tracksLoaded).some(v => v);
      if (!hasTracks) {
        addLog("ERROR: NO AUDIO DATA", 'alert');
        setShowSettings(true);
        return;
      }
      
      audioEngine.start();
      setIsPlaying(true);
      setShowSettings(false); 
      addLog("SESSION INITIALIZED", 'transition');
    }
  };

  const addLog = (message: string, type: 'info' | 'transition' | 'alert') => {
    setLogs(prev => [{
      timestamp: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' }),
      message,
      type
    }, ...prev.slice(0, 4)]);
  };

  const getThemeColor = () => {
    if (pace < 7) return '#2dd4bf'; // Teal-400
    if (pace < 12) return '#818cf8'; // Indigo-400
    return '#f43f5e'; // Rose-500
  };

  const getCurrentZone = () => {
    if (pace < 7) return "WARM UP";
    if (pace < 12) return "AEROBIC";
    return "MAX EFFORT";
  };

  return (
    <div className="relative h-screen w-full flex flex-col overflow-hidden bg-black selection:bg-white/20">
        <div className="scanlines"></div>
        
        {/* Dynamic ambient glow */}
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vw] rounded-full opacity-20 pointer-events-none transition-all duration-1000 ease-linear blur-[100px]"
          style={{
            background: `radial-gradient(circle, ${getThemeColor()}, transparent 70%)`,
          }}
        />

        {view === 'RUN' ? (
            <>
                {/* Top Bar */}
                <header className="relative z-20 flex justify-between items-center p-6 border-b border-white/5 bg-black/40 backdrop-blur-md">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-6 bg-current rounded-sm shadow-[0_0_10px_currentColor]" style={{ color: getThemeColor() }}></div>
                        <div>
                            <h1 className="text-xl font-bold font-mono-tech tracking-wider text-white">STRIDESYNC</h1>
                            <div className="text-[10px] text-slate-400 font-mono tracking-[0.2em] uppercase">AI Music Engine</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setView('COACH')}
                            className="px-4 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-[10px] font-bold font-mono-tech uppercase tracking-widest text-teal-400 transition-all hover:scale-105"
                        >
                            AI Coach
                        </button>
                        <button 
                            onClick={() => setShowSettings(!showSettings)}
                            className={`p-2 rounded-full transition-all duration-300 ${showSettings ? 'bg-white text-black' : 'bg-white/5 text-white hover:bg-white/10'}`}
                        >
                            <IconSettings />
                        </button>
                    </div>
                </header>

                {/* Main Content Area */}
                <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-xl mx-auto px-6 animate-[fadeIn_0.5s_ease-out]">
                    
                    {/* Central "Reactor" Core */}
                    <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center mb-8">
                        {/* Background Rings */}
                        <div className="absolute inset-0 border border-white/10 rounded-full"></div>
                        <div className="absolute inset-4 border border-white/5 rounded-full border-dashed animate-[spin_10s_linear_infinite]"></div>
                        
                        {/* The Visualizer Canvas */}
                        <div className="absolute inset-[-20px] rounded-full overflow-visible">
                             <Visualizer isPlaying={isPlaying} color={getThemeColor()} />
                        </div>

                        {/* Center Stats */}
                        <div className="relative z-10 flex flex-col items-center justify-center text-center">
                            <span 
                                className="text-7xl font-black italic font-mono-tech tracking-tighter tabular-nums drop-shadow-2xl transition-colors duration-300" 
                                style={{ 
                                    color: 'white',
                                    textShadow: `0 0 30px ${getThemeColor()}`,
                                    WebkitTextStroke: '1px rgba(255,255,255,0.1)' 
                                }}
                            >
                                {pace.toFixed(1)}
                            </span>
                            <span className="text-xs font-bold tracking-[0.3em] text-slate-400 mt-[-5px] uppercase">km/h</span>
                            
                            <div 
                                className="mt-4 px-3 py-1 rounded-sm text-[10px] font-bold tracking-widest uppercase border transition-colors duration-300"
                                style={{ 
                                    borderColor: `${getThemeColor()}40`,
                                    backgroundColor: `${getThemeColor()}10`,
                                    color: getThemeColor()
                                }}
                            >
                                {getCurrentZone()}
                            </div>
                        </div>
                    </div>

                    {/* Slider Control (Treadmill style) */}
                    <div className="w-full glass-panel p-6 rounded-2xl mb-4 relative overflow-hidden group">
                         {/* Decorative background lines */}
                         <div className="absolute top-0 right-0 w-24 h-full bg-gradient-to-l from-white/5 to-transparent pointer-events-none"></div>

                        <div className="flex justify-between items-end mb-4 font-mono-tech text-xs text-slate-400 tracking-wider">
                            <span>PACE CONTROL</span>
                            <span style={{ color: getThemeColor() }}>MANUAL OVERRIDE</span>
                        </div>
                        
                        <input
                            type="range"
                            min="0"
                            max="20"
                            step="0.5"
                            value={pace}
                            onChange={(e) => setPace(parseFloat(e.target.value))}
                            className="w-full relative z-10"
                        />
                        
                        <div className="flex justify-between mt-2 text-[9px] text-slate-600 font-mono uppercase tracking-widest">
                            <span>Rest</span>
                            <span>Jog</span>
                            <span>Run</span>
                            <span>Sprint</span>
                        </div>
                    </div>

                    {/* HUD Console */}
                    <div className="w-full h-24 relative overflow-hidden font-mono text-[10px] rounded-lg border-l-2 border-white/20 pl-4 py-2">
                         <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-black via-transparent to-transparent opacity-80 z-0"></div>
                         <div className="relative z-10 flex flex-col-reverse h-full">
                            {logs.length === 0 && <span className="text-slate-700 animate-pulse">>> SYSTEM READY. AWAITING INPUT.</span>}
                            {logs.map((log, i) => (
                                <div key={i} className="mb-1 flex gap-2 animate-[slideIn_0.2s_ease-out]">
                                    <span className="text-slate-600 opacity-50">{log.timestamp}</span>
                                    <span style={{ 
                                        color: log.type === 'transition' ? getThemeColor() : log.type === 'alert' ? '#f87171' : '#94a3b8' 
                                    }}>
                                        {log.type === 'alert' ? '!! ' : '> '} {log.message}
                                    </span>
                                </div>
                            ))}
                         </div>
                    </div>

                </main>

                {/* Bottom Floating Action Button */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30">
                     {!isPlaying ? (
                        <button 
                            onClick={toggleSession}
                            className="group relative flex items-center gap-3 px-8 py-4 bg-white text-black font-bold font-mono-tech rounded-full hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                        >
                            <IconRun />
                            <span className="tracking-widest">START RUN</span>
                            <div className="absolute inset-0 rounded-full border border-white opacity-0 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500"></div>
                        </button>
                     ) : (
                        <button 
                            onClick={toggleSession}
                            className="flex items-center gap-2 px-8 py-3 bg-red-500/20 text-red-400 border border-red-500/50 font-bold font-mono-tech rounded-full hover:bg-red-500/30 transition-all duration-300 backdrop-blur-md"
                        >
                            <div className="w-2 h-2 bg-red-500 rounded-sm animate-pulse"></div>
                            <span className="tracking-widest">STOP</span>
                        </button>
                     )}
                </div>

                {/* Settings Modal (Slide Up) */}
                <div 
                    className={`absolute inset-x-0 bottom-0 z-40 bg-[#0a0a0a] border-t border-white/10 rounded-t-3xl p-6 pb-12 transition-transform duration-500 ease-in-out ${showSettings ? 'translate-y-0' : 'translate-y-full'}`}
                    style={{ boxShadow: '0 -10px 50px rgba(0,0,0,0.8)' }}
                >
                    <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mb-6"></div>
                    
                    <div className="flex items-center gap-2 mb-6 text-slate-400">
                        <IconMusic />
                        <h2 className="text-sm font-bold font-mono-tech uppercase tracking-widest">Audio Source Config</h2>
                    </div>

                    <div className="space-y-4">
                        {[
                            { state: TempoState.SLOW, label: "WARM UP (< 7km/h)", color: "text-teal-400" },
                            { state: TempoState.MEDIUM, label: "CRUISING (7-12 km/h)", color: "text-indigo-400" },
                            { state: TempoState.FAST, label: "SPRINT (> 12 km/h)", color: "text-rose-400" }
                        ].map((zone) => (
                            <div key={zone.state} className="group relative bg-white/5 border border-white/5 hover:border-white/20 rounded-xl p-4 transition-all duration-200">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-1.5 h-1.5 rounded-full ${tracksLoaded[zone.state] ? 'bg-green-400 shadow-[0_0_8px_#4ade80]' : 'bg-slate-700'}`}></div>
                                        <span className={`text-xs font-bold ${zone.color} font-mono-tech`}>{zone.label}</span>
                                    </div>
                                    <button 
                                        onClick={() => fileInputRefs[zone.state].current?.click()}
                                        className="text-[10px] font-bold px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded text-slate-300 transition-colors uppercase"
                                    >
                                        {tracksLoaded[zone.state] ? 'Replace' : 'Select File'}
                                    </button>
                                </div>
                                <input 
                                    type="file" 
                                    accept="audio/*"
                                    className="hidden"
                                    ref={fileInputRefs[zone.state]}
                                    onChange={(e) => handleFileUpload(e, zone.state)}
                                />
                            </div>
                        ))}
                    </div>
                    
                    <button 
                        onClick={() => setShowSettings(false)}
                        className="w-full mt-6 py-4 text-xs font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest"
                    >
                        Collapse Menu
                    </button>
                </div>
            </>
        ) : (
            <CoachView pace={pace} isPlaying={isPlaying} onBack={() => setView('RUN')} />
        )}
    </div>
  );
};

export default App;