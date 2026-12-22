"use client";

import React, { useState } from 'react';
import { useStore } from '@/store/useStore';

export default function AIAvatar() {
  const isSpeaking = useStore((state) => state.isSpeaking);
  
  // You can easily adjust these percentages to perfectly align the lips!
  // Since the head is slightly tilted, a Polygon works much better than a straight box.
  const xLeft = 66.5;       // Left corner of mouth
  const xRight = 77.5;      // Right corner of mouth (width ~11%)
  
  // The mouth tilts UP towards the right side of the image
  const yTopLeft = 33.5;    // Top edge on the left
  const yBottomLeft = 35.2; // Bottom edge on the left
  const yTopRight = 32.5;   // Top edge on the right
  const yBottomRight = 34.2;// Bottom edge on the right

  return (
    <div className="w-full h-full rounded-3xl overflow-hidden shadow-2xl relative bg-black">
      
      {/* Base Image */}
      <div 
        className="absolute inset-0 bg-no-repeat bg-cover bg-center"
        style={{ backgroundImage: "url('/avatar.jpg')" }}
      />
      
      {/* Animated Lips Overlay */}
      <div 
        className={`absolute inset-0 bg-no-repeat bg-cover bg-center transition-all ${isSpeaking ? 'animate-talk' : ''}`}
        style={{ 
          backgroundImage: "url('/avatar.jpg')",
          clipPath: `polygon(${xLeft}% ${yTopLeft}%, ${xRight}% ${yTopRight}%, ${xRight}% ${yBottomRight}%, ${xLeft}% ${yBottomLeft}%)`
        }}
      />

      {/* Embedded CSS for the talking animation */}
      <style>{`
        @keyframes talk {
          0%, 100% { transform: translateY(0) scaleY(1); }
          50% { transform: translateY(2px) scaleY(1.3); }
        }
        .animate-talk {
          animation: talk 0.25s infinite alternate;
          transform-origin: 50% ${yTopLeft}%;
        }
      `}</style>
      
      {/* Decorative pulse for speech visualization */}
      {isSpeaking && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-1 items-end h-6 z-10">
          {[1, 2, 3, 4, 5].map((i) => (
            <div 
              key={i} 
              className="w-1.5 bg-blue-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]" 
              style={{ 
                height: `${Math.random() * 100}%`,
                animationDelay: `${i * 100}ms`,
                animationDuration: '300ms'
              }} 
            />
          ))}
        </div>
      )}
    </div>
  );
}
