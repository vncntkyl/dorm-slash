import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { motion, useReducedMotion } from "framer-motion"

export function App() {
  const reducedMotion = useReducedMotion()
  const entrance = {
    hidden: { opacity: 0, y: reducedMotion ? 0 : 14 },
    visible: { opacity: 1, y: 0 },
  }
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        visible: {
          transition: {
            staggerChildren: reducedMotion ? 0 : 0.09,
            delayChildren: reducedMotion ? 0 : 0.18,
          },
        },
      }}
      className="mx-auto max-w-md pb-6"
    >
      <motion.p
        variants={entrance}
        transition={{ duration: reducedMotion ? 0 : 0.35 }}
        className="text-xs font-medium tracking-[0.16em] text-primary uppercase"
      >
        Welcome to Dorm Split
      </motion.p>
      <motion.p
        variants={entrance}
        transition={{ duration: reducedMotion ? 0 : 0.35 }}
        className="mt-3 text-sm leading-relaxed text-muted-foreground"
      >
        Let's get you started!
      </motion.p>
      <motion.div
        variants={entrance}
        transition={{ duration: reducedMotion ? 0 : 0.35 }}
        className="mt-8 grid gap-3"
      >
        <Button asChild className="h-12 rounded-xl">
          <Link to="/login">Log in</Link>
        </Button>
        <Button asChild variant="secondary" className="h-12 rounded-xl">
          <Link to="/signup">Register</Link>
        </Button>
      </motion.div>
    </motion.div>
  )
}
export default App
