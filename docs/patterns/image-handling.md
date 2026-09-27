# Contentful Image Handling

This document explains how images from Contentful are optimized and displayed in this project.

## Overview

This project uses a custom image loader that integrates with [Contentful's Images API](https://www.contentful.com/developers/docs/references/images-api/) to apply transformations at the CDN level.

## Configuration

### Next.js Configuration

The Next.js config in `next.config.ts` is set up to:

1. Allow images from Contentful's asset domain
2. Use a custom loader for image optimization
3. Use mobile-tuned `deviceSizes`/`imageSizes` and a restricted `qualities` list

```ts
// next.config.ts
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.ctfassets.net" }],
    loader: "custom",
    loaderFile: "./lib/contentful/imageLoader.ts",
    qualities: [25, 50, 75, 95],
    deviceSizes: [384, 480, 640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
};
```

### The Custom Image Loader

The loader in `lib/contentful/imageLoader.ts` transforms Contentful image URLs:

```typescript
export default function contentfulImageLoader({
  src,
  quality,
  width,
}: {
  src: string;
  quality?: number;
  width: number;
}) {
  const url = new URL(src);
  url.searchParams.set("fm", "webp"); // Convert to WebP format
  url.searchParams.set("w", width.toString()); // Set width
  url.searchParams.set("q", quality?.toString() || "75"); // Set quality
  return url.href;
}
```

This means:

- **Format**: Images are automatically converted to WebP for better compression
- **Width**: Responsive widths are applied based on the requested size
- **Quality**: Defaults to 75% (configurable per image)

## Using Images

### With Next.js Image Component

Use the standard Next.js `Image` component with Contentful URLs:

```tsx
import Image from "next/image";

<Image
  src="https://images.ctfassets.net/your-space/your-image.jpg"
  width={800}
  height={600}
  alt="Description of the image"
/>;
```

The custom loader automatically transforms this to:

```
https://images.ctfassets.net/your-space/your-image.jpg?fm=webp&w=800&q=75
```

### Customizing Quality

Override the default quality per image:

```tsx
<Image
  src="https://images.ctfassets.net/..."
  width={800}
  height={600}
  quality={90} // Higher quality for important images
  alt="High quality product image"
/>
```

### Fill Mode

For responsive images that fill their container:

```tsx
<div className="relative h-64 w-full">
  <Image
    src="https://images.ctfassets.net/..."
    fill
    style={{ objectFit: "cover" }}
    alt="Full-width banner"
  />
</div>
```

## The MediaWrapper Component

This project includes a `MediaWrapper` component (`components/media-wrapper/media-wrapper.tsx`) that renders `mediaWrapper` entries with `next/image`, handling focal points, captions, and multiple display variants.

```tsx
import { ComponentResolver } from "@/components/rendering";

// The MediaWrapper is automatically used when rendering media entries
<ComponentResolver data={mediaWrapperEntry} />;
```

### Variants

Pass a `variant` via `extraProps` (or directly when importing `MediaWrapper` yourself) to control how the image is laid out:

- **`cover`** (default) — fills the width, preserving the image's natural aspect ratio. Uses the asset's own dimensions to compute `aspect-ratio`.
- **`fill`** — fills the parent container completely; the parent needs `position: relative` and defined dimensions.
- **`avatar`** — circular crop at a fixed pixel `size` (default 64), ideal for person/organization photos.

```tsx
<ComponentResolver data={mediaWrapperEntry} extraProps={{ variant: "avatar", size: 96 }} />
```

### Focal Points

Contentful's MediaWrapper content type can include focal point data (`{ x, y }`, optionally nested under `focalPoint`), which specifies where the important part of an image is. `MediaWrapper` converts this into an `object-position` value so the right area stays visible when the image is cropped by its aspect ratio.

### Captions

If a MediaWrapper entry has a `caption` field, it renders as an overlay in the bottom-right corner of the image (skipped for the `avatar` variant).

### Priority Loading

Pass `priority: true` via `extraProps` for above-the-fold images (hero banners, LCP candidates) — this disables lazy loading and sets `fetchPriority="high"`.

## Contentful Images API

The loader uses Contentful's Images API. Here are the available parameters:

| Parameter | Description      | Example                            |
| --------- | ---------------- | ---------------------------------- |
| `w`       | Width in pixels  | `w=800`                            |
| `h`       | Height in pixels | `h=600`                            |
| `fit`     | Resize behavior  | `fit=fill`, `fit=pad`, `fit=scale` |
| `fm`      | Output format    | `fm=webp`, `fm=jpg`, `fm=png`      |
| `q`       | Quality (1-100)  | `q=80`                             |
| `f`       | Focus area       | `f=face`, `f=center`, `f=top_left` |

### Example Transformations

```
# Original
https://images.ctfassets.net/.../image.jpg

# Resized to 400px width, WebP format
https://images.ctfassets.net/.../image.jpg?w=400&fm=webp

# Cropped to 16:9, centered
https://images.ctfassets.net/.../image.jpg?w=800&h=450&fit=fill&f=center

# High quality PNG
https://images.ctfassets.net/.../image.jpg?fm=png&q=100
```

## Best Practices

### Always Provide Dimensions

Next.js requires either `width`/`height` or `fill` for images:

```tsx
// With explicit dimensions
<Image src="..." width={800} height={600} alt="..." />

// With fill (container must have defined size)
<div className="relative h-64">
  <Image src="..." fill alt="..." />
</div>
```

### Use Appropriate Quality

- **Hero images**: 85-90 quality
- **Thumbnails**: 70-75 quality (default)
- **Decorative images**: 60-70 quality

```tsx
<Image src="..." quality={85} alt="..." />
```

### Add Meaningful Alt Text

Always include descriptive alt text:

```tsx
// Good
<Image alt="Team members collaborating in a meeting room" />

// Bad
<Image alt="image" />
<Image alt="" />
```

### Use Priority for Above-the-Fold

For images visible immediately on page load:

```tsx
<Image
  src="..."
  priority // Preloads the image
  alt="Hero banner"
/>
```

### Handle Missing Images

Check if the image exists before rendering:

```tsx
{
  image ? <Image src={image.url} alt={image.description} /> : <div className="bg-muted h-48" />;
}
```

## Common Pitfalls

### Forgetting the Domain Configuration

If you see errors about unallowed image domains, make sure `images.ctfassets.net` is in your Next.js config:

```ts
// next.config.ts
images: {
  remotePatterns: [{ protocol: "https", hostname: "images.ctfassets.net" }],
}
```

### Using Wrong Dimensions

Contentful images have specific dimensions. Request sizes close to what you need:

```tsx
// Less optimal - downloading larger than needed
<Image src="..." width={1920} className="w-96" alt="..." />

// Better - request appropriate size
<Image src="..." width={384} alt="..." />
```

### Not Handling Null Assets

Contentful fields can be empty:

```tsx
// May crash if thumbnail is null
<Image src={fields.thumbnail.fields.file.url} />;

// Safe
{
  fields.thumbnail && <Image src={fields.thumbnail.fields.file.url} />;
}
```

## Performance Tips

1. **Use the sizes attribute** for responsive images:

   ```tsx
   <Image src="..." sizes="(max-width: 768px) 100vw, 50vw" fill alt="..." />
   ```

2. **Lazy load below-the-fold images** (default behavior)

3. **Use priority for LCP images** (largest contentful paint)

4. **Consider placeholder** for better UX:
   ```tsx
   <Image src="..." placeholder="blur" blurDataURL="data:image/..." alt="..." />
   ```

## Next Steps

- [Global Settings](./global-settings.md) - App-wide configuration
- [Component Overview](../components/overview.md) - How components render images
