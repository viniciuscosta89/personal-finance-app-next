'use client';

import {
  NavigationMenu,
  NavigationMenuList,
} from '@/components/ui/navigation-menu';
import { NAVIGATION_ITEMS } from '@/consts/navigation';
import MobileMenuItem from './MobileMenuItem';

const MobileMenu = () => {
  return (
    <NavigationMenu className="sticky bottom-0 z-50 w-full max-w-full items-center rounded-t-md bg-grey-900 px-4 py-2 text-grey-300 lg:hidden">
      <NavigationMenuList className="gap-0 md:gap-10">
        {NAVIGATION_ITEMS.map((item) => (
          <MobileMenuItem
            key={item.href}
            href={item.href}
            icon={item.icon}
            label={item.label}
          />
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
};

export default MobileMenu;
