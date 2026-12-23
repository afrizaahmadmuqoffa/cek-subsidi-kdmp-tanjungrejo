import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={688}
      height={512}
      aria-hidden="true"
      className={cn("h-9 w-auto shrink-0 object-contain", className)}
    />
  );
}
