'use client';

import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { CheckIcon } from '@phosphor-icons/react';
import { cn } from 'cn';

/**
 * From shadcn/ui, in Aura's shapes, with only the parts the site needs. For the
 * rest (actions, submenus, choices): `pnpm exec shadcn add dropdown-menu --view`.
 */
function DropdownMenu(props: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

function DropdownMenuTrigger(props: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

function DropdownMenuContent({
  align = 'end',
  side = 'bottom',
  sideOffset = 8,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<MenuPrimitive.Positioner.Props, 'align' | 'side' | 'sideOffset'>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn(
            'max-h-(--available-height) min-w-44 origin-(--transform-origin) overflow-y-auto rounded-3xl border border-edge bg-popover p-2 text-popover-foreground shadow-glass backdrop-blur-xl outline-none',
            'duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 motion-reduce:animate-none',
            className,
          )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

/** A link to another page. The current page has a tick, so it doesn't depend on colour. */
function DropdownMenuLinkItem({ className, children, ...props }: MenuPrimitive.LinkItem.Props) {
  return (
    <MenuPrimitive.LinkItem
      data-slot="dropdown-menu-link-item"
      className={cn(
        "group relative flex min-h-11 items-center gap-2 rounded-lg py-1 pr-10 pl-3 text-small font-semibold outline-none select-none focus:bg-accent focus-visible:outline-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
        className,
      )}
      {...props}
    >
      {children}
      <CheckIcon
        weight="bold"
        aria-hidden
        className="absolute right-3 hidden group-aria-[current]:block"
      />
    </MenuPrimitive.LinkItem>
  );
}

export { DropdownMenu, DropdownMenuContent, DropdownMenuLinkItem, DropdownMenuTrigger };
