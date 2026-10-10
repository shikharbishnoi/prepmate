'use client';

import { forwardRef, useImperativeHandle } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { cn } from '@web/lib/utils';

export type OrbState = 'idle' | 'speaking' | 'listening' | 'processing';

export interface AIOrbHandle {
  setAmplitude: (volume: number) => void;
}

interface AIOrbProps {
  state: OrbState;
  className?: string;
}

export const AIOrb = forwardRef<AIOrbHandle, AIOrbProps>(({ state, className }, ref) => {
  // 1. Create a raw motion value that sits outside React's render cycle
  const volumeNode = useMotionValue(0);

  // 2. Transform the raw 0-255 volume into scale and opacity values
  const dynamicScale = useTransform(volumeNode, [0, 255], [1, 1.4]);
  const dynamicOpacity = useTransform(volumeNode, [0, 255], [0.8, 1]);

  useImperativeHandle(
    ref,
    () => ({
      setAmplitude: (volume: number) => {
        // 3. Inject the volume directly into the motion node
        // If not speaking, force it to 0 so background noise doesn't twitch the orb
        if (state === 'speaking') {
          volumeNode.set(volume);
        } else {
          volumeNode.set(0);
        }
      },
    }),
    [state, volumeNode],
  );

  const variants = {
    idle: {
      scale: 1,
      opacity: 0.6,
      boxShadow: '0px 0px 20px 0px rgba(139, 92, 246, 0.4)',
      transition: { duration: 2, repeat: Infinity, repeatType: 'reverse' as const },
    },
    speaking: {
      // Removed scale and opacity. The style prop handles these now.
      boxShadow: [
        '0px 0px 30px 10px rgba(59, 130, 246, 0.6)',
        '0px 0px 40px 15px rgba(59, 130, 246, 0.8)',
        '0px 0px 30px 10px rgba(59, 130, 246, 0.6)',
      ],
      transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' as const },
    },
    listening: {
      scale: [1, 1.05, 1],
      opacity: [0.5, 0.9, 0.5],
      boxShadow: [
        '0px 0px 20px 5px rgba(16, 185, 129, 0.3)',
        '0px 0px 40px 15px rgba(16, 185, 129, 0.6)',
        '0px 0px 20px 5px rgba(16, 185, 129, 0.3)',
      ],
      transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' as const },
    },
    processing: {
      scale: [1, 1.1, 1],
      opacity: 0.8,
      boxShadow: '0px 0px 30px 10px rgba(245, 158, 11, 0.6)',
      rotate: [0, 360],
      transition: { duration: 2, repeat: Infinity, ease: 'linear' as const },
    },
  };

  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      <motion.div
        className="absolute w-24 h-24 rounded-full mix-blend-screen filter blur-xl"
        variants={variants}
        initial="idle"
        animate={state}
        style={{
          background: 'radial-gradient(circle, rgba(139,92,246,1) 0%, rgba(59,130,246,0) 70%)',
        }}
      />
      <motion.div
        className="absolute w-16 h-16 rounded-full mix-blend-screen filter blur-md"
        variants={variants}
        initial="idle"
        animate={state}
        style={{
          background: 'radial-gradient(circle, rgba(236,72,153,1) 0%, rgba(168,85,247,0) 70%)',
        }}
      />
      <motion.div
        className={cn(
          'relative z-10 w-12 h-12 rounded-full bg-white/90',
          // REMOVED: state === 'speaking' && 'animate-pulse'
          // CSS animations break Framer Motion inline styles
        )}
        variants={variants}
        initial="idle"
        animate={state}
        style={state === 'speaking' ? { scale: dynamicScale, opacity: dynamicOpacity } : {}}
      />
    </div>
  );
});

AIOrb.displayName = 'AIOrb';
