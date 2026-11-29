import {
  Award,
  Code2,
  Crosshair,
  Scale,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { SecurityService } from "@/lib/types";

export function ServiceIcon({
  iconKey,
  className = "h-5 w-5 text-[#38BDF8]",
}: {
  iconKey: SecurityService["iconKey"];
  className?: string;
}) {
  switch (iconKey) {
    case "shield":
      return <ShieldCheck className={className} strokeWidth={1.85} />;
    case "crosshair":
      return <Crosshair className={className} strokeWidth={1.85} />;
    case "badge":
      return <Award className={className} strokeWidth={1.85} />;
    case "scale":
      return <Scale className={className} strokeWidth={1.85} />;
    case "bolt":
      return <Zap className={className} strokeWidth={1.85} />;
    case "code":
      return <Code2 className={className} strokeWidth={1.85} />;
  }
}
