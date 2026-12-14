import { AnimatePresence, motion } from 'framer-motion';

/**
 * Kinetic 3-Strip Editorial Curtain Wipe (`PageTransition`).
 * Animates route transitions between `/` and `/workspace` using BriefReady's exact
 * palette (#142139 Deep Navy, #E91C25 Signature Red, #D4E96F Lime).
 */
const CURTAIN_STRIPS = [
  { id: 'navy', color: '#142139', delay: 0 },
  { id: 'red', color: '#E91C25', delay: 0.045 },
  { id: 'lime', color: '#D4E96F', delay: 0.09 },
];

export default function PageTransition({ isTransitioning, transitionKey }) {
  return (
    <AnimatePresence>
      {isTransitioning && (
        <motion.div
          key={`curtain-${transitionKey}`}
          className="pointer-events-none fixed inset-0 z-[70] flex flex-col"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          aria-hidden="true"
        >
          {CURTAIN_STRIPS.map((strip) => (
            <motion.div
              key={strip.id}
              className="w-full flex-1 border-b-[1.5px] border-[#142139]"
              style={{ backgroundColor: strip.color }}
              initial={{ x: '-100%' }}
              animate={{
                x: ['-100%', '0%', '100%'],
              }}
              transition={{
                duration: 0.48,
                times: [0, 0.46, 1],
                ease: [0.76, 0, 0.24, 1],
                delay: strip.delay,
              }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
