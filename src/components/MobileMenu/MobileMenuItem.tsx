'use client';

import {
  NavigationMenuItem,
  NavigationMenuLink,
} from '@/components/ui/navigation-menu';
import { useIsActive } from '@/hooks/use-is-active';
import type { NavItem } from '@/types/navigation';
import Link from 'next/link';

const MobileMenuItem = ({ href, icon, label }: NavItem) => {
  const IconComponent = icon;

  return (
    <NavigationMenuItem>
      <NavigationMenuLink asChild>
        <Link
          href={href}
          className={`relative min-h-[65px] items-center justify-center gap-1 rounded-t-md rounded-b-none px-5 pt-2 text-grey-100 transition-all duration-300 ease-in-out after:absolute after:bottom-0 after:left-0 after:h-1 after:w-full after:transition after:duration-300 after:ease-in-out hover:text-grey-100 md:px-6 after:[*] ${
            useIsActive(href)
              ? 'bg-white pb-3 text-grey-900 after:bg-green'
              : 'bg-transparent pb-2 text-grey-100'
          }`}
        >
          <IconComponent
            weight="fill"
            className={useIsActive(href) ? 'text-green' : 'text-inherit'}
            size="24"
            aria-label={label}
          />
          <strong className="hidden text-size-5-bold md:block">{label}</strong>
        </Link>
      </NavigationMenuLink>
    </NavigationMenuItem>
  );
};

export default MobileMenuItem;
