'use client';

import { forwardRef, useImperativeHandle } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { cn } from '@web/lib/utils';

export type OrbState = 'idle' | 'speaking' | 'listening' | 'processing';

export interface AIOrbHandle {
  pulse: () => void;
}

interface AIOrbProps {
  state: OrbState;
  className?: string;
}

export const AIOrb = forwardRef<AIOrbHandle, AIOrbProps>(({ state, className }, ref) => {
  const controls = useAnimation();

  useImperativeHandle(ref, () => ({
    pulse: () => {
      controls.start({
        scale: [1, 1.25, 1],
        opacity: [0.8, 1, 0.8],
        boxShadow: [
          '0px 0px 30px 10px rgba(59, 130, 246, 0.6)',
          '0px 0px 55px 25px rgba(168, 85, 247, 0.95)',
          '0px 0px 30px 10px rgba(59, 130, 246, 0.6)',
        ],
        transition: { duration: 0.15, ease: 'easeOut' as const },
      });
    },
  }));

  // Define animation variants for the orb
  const variants = {
    idle: {
      scale: 1,
      opacity: 0.6,
      boxShadow: '0px 0px 20px 0px rgba(139, 92, 246, 0.4)', // soft violet
      transition: { duration: 2, repeat: Infinity, repeatType: 'reverse' as const },
    },
    speaking: {
      scale: [1, 1.05, 1],
      opacity: [0.7, 0.85, 0.7],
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
        '0px 0px 20px 5px rgba(16, 185, 129, 0.3)', // emerald
        '0px 0px 40px 15px rgba(16, 185, 129, 0.6)',
        '0px 0px 20px 5px rgba(16, 185, 129, 0.3)',
      ],
      transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' as const },
    },
    processing: {
      scale: [1, 1.1, 1],
      opacity: 0.8,
      boxShadow: '0px 0px 30px 10px rgba(245, 158, 11, 0.6)', // amber
      rotate: [0, 360],
      transition: { duration: 2, repeat: Infinity, ease: 'linear' as const },
    },
  };

  // When speaking, imperative controls take priority over variants.
  // The variant provides a subtle baseline; pulse() overrides it on each word.
  const animateProp = state === 'speaking' ? controls : state;

  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      {/* Background glow layers */}
      <motion.div
        className="absolute w-24 h-24 rounded-full mix-blend-screen filter blur-xl"
        variants={variants}
        initial="idle"
        animate={animateProp}
        style={{
          background: 'radial-gradient(circle, rgba(139,92,246,1) 0%, rgba(59,130,246,0) 70%)',
        }}
      />
      <motion.div
        className="absolute w-16 h-16 rounded-full mix-blend-screen filter blur-md"
        variants={variants}
        initial="idle"
        animate={animateProp}
        style={{
          background: 'radial-gradient(circle, rgba(236,72,153,1) 0%, rgba(168,85,247,0) 70%)',
        }}
      />
      {/* Core orb */}
      <motion.div
        className={cn(
          'relative z-10 w-12 h-12 rounded-full bg-white/90',
          state === 'speaking' && 'animate-pulse',
        )}
        variants={variants}
        initial="idle"
        animate={animateProp}
      />
    </div>
  );
});

AIOrb.displayName = 'AIOrb';
