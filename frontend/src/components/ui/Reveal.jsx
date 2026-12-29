import { motion, useReducedMotion } from "motion/react";
import { EASE } from "../../utils/helpers.js";

export default function Reveal({children,className="",delay=0,once=true}){
  const reduced=useReducedMotion();
  return <motion.div className={className} initial={reduced?false:{opacity:0,y:40}} whileInView={{opacity:1,y:0}} viewport={{once,margin:"0px 0px -48px 0px"}} transition={{duration:.52,delay:Math.min(delay,.09),ease:EASE}}>{children}</motion.div>;
}
