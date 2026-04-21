import { useEffect } from 'react';
import { animate, useMotionValue, useTransform, motion } from 'motion/react';
import { useLanguage } from '@/src/lib/i18n';

interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  decimals?: number;
  className?: string;
}

export function AnimatedNumber({ 
  value, 
  prefix = '', 
  suffix = '', 
  duration = 0.6,
  decimals = 2,
  className = ''
}: AnimatedNumberProps) {
  const { privacyMode } = useLanguage();
  const motionValue = useMotionValue(0);
  const displayValue = useTransform(motionValue, (latest) => {
    if (privacyMode) return '****';
    // Format with specified decimal places using standard international number format (comma for thousands)
    const formatted = latest.toLocaleString('de-DE', { 
      minimumFractionDigits: decimals, 
      maximumFractionDigits: decimals 
    });
    return `${prefix}${formatted}${suffix}`;
  });

  useEffect(() => {
    const controls = animate(motionValue, value, { 
      duration,
      ease: [0.16, 1, 0.3, 1], // Custom cubic-bezier for a premium, snappy feel
    });
    return () => controls.stop();
  }, [value, motionValue, duration]);

  return (
    <motion.span className={className}>
      {displayValue}
    </motion.span>
  );
}
