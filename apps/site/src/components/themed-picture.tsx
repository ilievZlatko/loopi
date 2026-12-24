import { getImageProps, type StaticImageData } from 'next/image';

/** A picture with a light and a dark version. The browser loads only the one it needs. */
export function ThemedPicture({
  picture,
  alt,
  width,
  first = false,
  className,
}: {
  picture: { light: StaticImageData; dark: StaticImageData };
  alt: string;
  width: number;
  /** Visible without scrolling, so it loads before everything else. */
  first?: boolean;
  className: string;
}) {
  const height = Math.round((width * picture.light.height) / picture.light.width);
  const common = { alt, width, height, quality: 85 };
  const dark = getImageProps({ ...common, src: picture.dark }).props;
  const light = getImageProps({
    ...common,
    src: picture.light,
    loading: first ? 'eager' : 'lazy',
    fetchPriority: first ? 'high' : 'auto',
  }).props;

  return (
    <picture className={`block ${className}`}>
      <source media="(prefers-color-scheme: dark)" srcSet={dark.srcSet} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- getImageProps passes it on */}
      <img {...light} className="h-auto w-full" />
    </picture>
  );
}
