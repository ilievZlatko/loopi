import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

/** From shadcn/ui, in Aura's shapes. One `default` button per screen. */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent font-semibold tracking-[-0.005em] transition-[background-color,translate] select-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/85',
        /** Glass: for everything beside the main button. */
        secondary:
          'border-edge bg-secondary text-secondary-foreground backdrop-blur-xl hover:bg-popover aria-expanded:bg-popover',
        ghost: 'text-foreground hover:bg-accent aria-expanded:bg-accent',
        link: 'text-foreground underline underline-offset-4 hover:decoration-2',
      },
      /** Heights are minimums: buttons grow with the visitor's text size. */
      size: {
        default: 'min-h-14.5 px-8 py-2 text-[1.0625rem]',
        sm: 'min-h-11 px-4 py-1 text-[0.9375rem]',
        icon: 'size-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
