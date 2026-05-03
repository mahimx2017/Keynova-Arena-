import React from 'react';
import { motion, HTMLMotionProps } from 'motion/react';
import { cn } from '@/src/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'pink' | 'blue' | 'green' | 'red' | 'ghost';
  glow?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'pink', glow = true, children, ...props }, ref) => {
    const variants = {
      pink: 'bg-cyber-pink/10 border-cyber-pink text-cyber-pink hover:bg-cyber-pink hover:text-black',
      blue: 'bg-cyber-blue/10 border-cyber-blue text-cyber-blue hover:bg-cyber-blue hover:text-black',
      green: 'bg-cyber-green/10 border-cyber-green text-cyber-green hover:bg-cyber-green hover:text-black',
      red: 'bg-cyber-red/10 border-cyber-red text-cyber-red hover:bg-cyber-red hover:text-black',
      ghost: 'bg-transparent border-white/20 text-white hover:bg-white/10'
    };

    const glows = {
      pink: 'shadow-[0_0_15px_rgba(255,0,255,0.4)] hover:shadow-[0_0_25px_rgba(255,0,255,0.8)]',
      blue: 'shadow-[0_0_15px_rgba(0,255,255,0.4)] hover:shadow-[0_0_25px_rgba(0,255,255,0.8)]',
      green: 'shadow-[0_0_15px_rgba(0,255,0,0.4)] hover:shadow-[0_0_25px_rgba(0,255,0,0.8)]',
      red: 'shadow-[0_0_15px_rgba(255,62,62,0.4)] hover:shadow-[0_0_25px_rgba(255,62,62,0.8)]',
      ghost: ''
    };

    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={cn(
          'relative px-6 py-3 rounded-lg border font-bold transition-all duration-300 backdrop-blur-sm',
          variants[variant],
          glow && glows[variant],
          className
        )}
        {...props}
      >
        {children}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';

interface CardProps extends HTMLMotionProps<'div'> {
  glow?: 'blue' | 'pink' | 'green' | 'red' | 'none';
}

export const Card = ({ children, className, glow = 'blue', ...props }: CardProps) => {
  const glowClasses = {
    blue: 'border-cyber-blue/30 shadow-[0_0_20px_rgba(0,255,255,0.1)] hover:border-cyber-blue/60 hover:shadow-[0_0_30px_rgba(0,255,255,0.2)]',
    pink: 'border-cyber-pink/30 shadow-[0_0_20px_rgba(255,0,255,0.1)] hover:border-cyber-pink/60 hover:shadow-[0_0_30px_rgba(255,0,255,0.2)]',
    green: 'border-cyber-green/30 shadow-[0_0_20px_rgba(0,255,0,0.1)] hover:border-cyber-green/60 hover:shadow-[0_0_30px_rgba(0,255,0,0.2)]',
    red: 'border-cyber-red/30 shadow-[0_0_20px_rgba(255,62,62,0.1)] hover:border-cyber-red/60 hover:shadow-[0_0_30px_rgba(255,62,62,0.2)]',
    none: 'border-white/10'
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      className={cn(
        'bg-white/5 border backdrop-blur-md p-6 rounded-2xl transition-all duration-500',
        glow !== 'none' && glowClasses[glow],
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
};
