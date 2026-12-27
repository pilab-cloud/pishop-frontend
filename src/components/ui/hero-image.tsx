'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { FC, PropsWithChildren } from 'react'

interface HeroImageProps extends PropsWithChildren {
  className?: string
}

export const HeroImage: FC<HeroImageProps> = ({ children, className }) => {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}
