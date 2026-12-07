import { cn } from "@/lib/utils";

type PortalStaticImageProps = {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  /** Fills positioned parent (parent must be `position: relative`). */
  fill?: boolean;
};

/** Local portal assets only — plain img to avoid Next image pipeline layout shift. */
export function PortalStaticImage({
  src,
  alt,
  className,
  width,
  height,
  fill,
}: PortalStaticImageProps) {
  if (fill) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={cn("portal-static-image--fill", className)}
        decoding="async"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} className={className} decoding="async" />
  );
}
