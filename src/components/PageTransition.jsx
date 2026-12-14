import { AnimatePresence, motion } from 'framer-motion';

/**
 * GPU-Accelerated 0.42s 3-Strip Kinetic Editorial Curtain Wipe (`PageTransition`).
 * Uses transform-only `x` translations with `will-change: transform` across
 * #142139 Deep Navy, #E91C25 Signature Red, and #D4E96F Lime.
 */
const CURTAIN_STRIPS = [
  { id: 'navy', color: '#142139', delay: 0 },
  { id: 'red', color: '#E91C25', delay: 0.035 },
  { id: 'lime', color: '#D4E96F', delay: 0.07 },
];

export default function PageTransition({ isTransitioning, transitionKey }) {
  return (
    <AnimatePresence>
      {isTransitioning && (
        <motion.div
          key={`curtain-${transitionKey}`}
          className="pointer-events-none fixed inset-0 z-[70] flex flex-col overflow-hidden"
          style={{ willChange: 'transform' }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          aria-hidden="true"
        >
          {CURTAIN_STRIPS.map((strip) => (
            <motion.div
              key={strip.id}
              className="w-full flex-1 border-b-[1.5px] border-[#142139]"
              style={{ backgroundColor: strip.color, willChange: 'transform' }}
              initial={{ x: '-100%' }}
              animate={{
                x: ['-100%', '0%', '100%'],
              }}
              transition={{
                duration: 0.42,
                times: [0, 0.48, 1],
                ease: [0.22, 1, 0.36, 1],
                delay: strip.delay,
              }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
