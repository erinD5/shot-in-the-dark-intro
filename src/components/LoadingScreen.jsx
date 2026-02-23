import { motion } from 'framer-motion'

export function LoadingScreen({ onLoaded }) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ delay: 2, duration: 0.5 }}
      onAnimationComplete={onLoaded}
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#0a0a0a]"
    >
      <div className="flex flex-col items-center gap-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 border-2 border-white/20 border-t-white rounded-full"
        />
        <p className="text-sm text-white/60">Loading gallery...</p>
      </div>
    </motion.div>
  )
}
