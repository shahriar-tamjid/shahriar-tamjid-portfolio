import { motion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
} & Omit<HTMLMotionProps<"div">, "children">;

/**
 * Reveal.tsx
 * --------------------------------------------------
 * This is a small reusable animation wrapper.
 *
 * It makes content fade in and move up when it enters the screen.
 * We use it on sections/cards to give the site a smooth premium feel.
 */
export default function Reveal({ children, className, delay = 0, y = 24, ...props }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}                 // Start hidden and slightly lower
      whileInView={{ opacity: 1, y: 0 }}          // Animate to visible position
      viewport={{ once: true, margin: "-80px" }}  // Animate once when near viewport
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
