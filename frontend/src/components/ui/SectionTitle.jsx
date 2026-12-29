import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { EASE } from "../../utils/helpers.js";

function twoTone(title){
 if(typeof title!=="string"||!title.trim())return title;
 const words=title.trim().split(" ");const last=words.pop();
 return <>{words.length>0&&words.join(" ")+" "}<em className="hl">{last}</em></>;
}

export default function SectionTitle({eyebrow,title,copy,link,linkText="VIEW ALL"}){
 const reduced=useReducedMotion();
 return <motion.div className="section-title" initial={reduced?false:{opacity:0,y:40}} whileInView={{opacity:1,y:0}} viewport={{once:true,margin:"0px 0px -48px 0px"}} transition={{duration:.52,ease:EASE}}><div><span className="eyebrow">{eyebrow}</span><h2>{twoTone(title)}</h2>{copy&&<p>{copy}</p>}</div>{link&&<Link to={link} className="text-link">{linkText}<ArrowRight size={16}/></Link>}</motion.div>;
}
