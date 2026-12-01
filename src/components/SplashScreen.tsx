import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Deen360Emblem, IslamicLatticePattern } from './IslamicMotifs';
import type { Language } from '../types';

interface SplashScreenProps {
  language: Language;
  onComplete: () => void;
}

export function SplashScreen({ language, onComplete }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 1800);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#043628] via-[#03261D] to-[#021510] text-[#F6F4EE]"
      data-testid="splash-screen"
    >
      <IslamicLatticePattern className="absolute inset-0 text-[#DBB15B]/[0.07]" />

      <div className="relative z-10 flex flex-col items-center px-6 text-center max-w-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-[#DBB15B]/30 bg-[#064A37]/60 shadow-2xl"
        >
          <Deen360Emblem className="h-14 w-14" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.45 }}
          className="font-arabic text-2xl text-[#E5C16F] mb-3"
        >
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.45 }}
          className="text-4xl font-bold tracking-tight text-white"
        >
          Deen360
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.45 }}
          className="mt-2 text-sm text-[#B7CEC5]"
        >
          {language === 'bn'
            ? 'কুরআন, নামাজ ও দৈনন্দিন ইবাদতের প্রশান্ত সঙ্গী'
            : 'Sacred clarity for daily devotion'}
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-10 flex flex-col items-center gap-4"
        >
          <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.5, ease: 'easeInOut' }}
              style={{ transformOrigin: 'left' }}
              className="h-full w-full bg-gradient-to-r from-[#10B981] to-[#DBB15B]"
            />
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[44px] px-5 py-2 text-xs font-medium text-[#D2E2DC] hover:text-white transition-colors"
          >
            {language === 'bn' ? 'প্রবেশ করুন' : 'Continue'}
          </button>
        </motion.div>
      </div>
    </div>
  );
}
