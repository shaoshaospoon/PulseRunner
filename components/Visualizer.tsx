import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../services/audioEngine';

interface VisualizerProps {
  isPlaying: boolean;
  color: string;
  className?: string;
}

const Visualizer: React.FC<VisualizerProps> = ({ isPlaying, color, className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // If not playing, we might still want to clear or show a static circle
    // but the animation loop is driven by audio data.
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    const analyser = audioEngine.analyser;

    // Configuration
    const baseRadius = 80;
    const barLenFactor = 0.6;
    
    const renderFrame = () => {
      // Handle resizing
      if (canvas.width !== canvas.offsetWidth || canvas.height !== canvas.offsetHeight) {
          canvas.width = canvas.offsetWidth;
          canvas.height = canvas.offsetHeight;
      }

      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      if (!analyser || !isPlaying) {
        // Draw idle state (faint circle)
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `${color}40`; // low opacity
        ctx.lineWidth = 2;
        ctx.stroke();
        return; 
      }

      const bufferLength = analyser.frequencyBinCount; // 128 (fftSize/2)
      const dataArray = new Uint8Array(bufferLength);
      analyser.getByteFrequencyData(dataArray);

      // Calculate bass impulse for thumping effect
      // Use lower frequencies (first 10 bins roughly)
      let bassTotal = 0;
      for (let i = 0; i < 10; i++) {
        bassTotal += dataArray[i];
      }
      const bassAverage = bassTotal / 10;
      const thumpScale = 1 + (bassAverage / 255) * 0.15; // Max 15% scale up

      // Apply thumping to the whole context
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(thumpScale, thumpScale);

      // Draw bars radially
      const bars = 64; // Number of bars to draw
      const angleStep = (Math.PI * 2) / bars;

      for (let i = 0; i < bars; i++) {
        // Map bar index to frequency index. 
        // We mirror the data: 0 -> max -> 0
        // Use roughly first half of spectrum which has most energy usually
        const dataIndex = Math.floor((i < bars / 2 ? i : bars - i) * (bufferLength / (bars / 1.5)));
        const value = dataArray[dataIndex] || 0;
        
        const barHeight = (value / 255) * 60 * barLenFactor; 

        ctx.rotate(angleStep);

        // Draw bar
        if (value > 10) {
            ctx.fillStyle = color;
            // Add glow
            ctx.shadowBlur = 15;
            ctx.shadowColor = color;
            
            ctx.beginPath();
            // Rounded bars
            ctx.roundRect(baseRadius, -2, Math.max(4, barHeight), 4, 2);
            ctx.fill();
            
            // Reset shadows for performance
            ctx.shadowBlur = 0;
        }
      }

      // Inner glow circle
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius - 5, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.3 + (bassAverage / 255) * 0.5; // Pulse opacity
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.restore();

      animationId = requestAnimationFrame(renderFrame);
    };

    renderFrame();

    // Start loop even if not playing to render static circle, 
    // but the useEffect dependency on isPlaying handles start/stop of logic usually.
    // Here we just run it once to init if isPlaying becomes true.
    if (isPlaying) {
        renderFrame();
    } else {
        // Draw one frame to clear/reset
        renderFrame();
    }

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [isPlaying, color]);

  return (
    <canvas 
      ref={canvasRef} 
      className={`w-full h-full ${className}`}
    />
  );
};

export default Visualizer;