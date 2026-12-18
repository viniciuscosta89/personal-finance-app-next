'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { NAVIGATION_ITEMS } from '@/consts/navigation';
import { ArrowFatLinesLeftIcon } from '@phosphor-icons/react/ssr';
import { AnimatePresence, motion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const CustomSidebar = () => {
  const { open, toggleSidebar } = useSidebar();
  // Read the pathname once: hooks cannot be called inside the `.map` callback.
  const pathname = usePathname();

  const SIDEBAR_WIDTH_ICON = '88px';

  return (
    <Sidebar
      className="rounded-r-2xl bg-grey-900 text-grey-300"
      collapsible="icon"
      style={
        {
          '--sidebar-width-icon': SIDEBAR_WIDTH_ICON,
        } as React.CSSProperties
      }
    >
      <div className="flex h-full flex-col gap-6">
        <SidebarHeader className="relative items-center px-8 py-10 md:items-start lg:min-h-[101px]">
          <AnimatePresence mode="wait">
            {open ? (
              <motion.div
                key="logo-large"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Image
                  src="/images/logo-large.svg"
                  alt="Logo"
                  width="121"
                  height="21"
                />
              </motion.div>
            ) : (
              <motion.div
                key="logo-small"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Image
                  src="/images/logo-small.svg"
                  alt="Logo"
                  width="13"
                  height="22"
                />
              </motion.div>
            )}
          </AnimatePresence>
          {/* <Image
            src="/images/logo-small.svg"
            alt="Logo"
            width="13"
            height="22"
            className="group-data-[collapsible=icon]:block group-data-[collapsible]:hidden"
          />

          <Image
            src="/images/logo-large.svg"
            alt="Logo"
            width="121"
            height="21"
            className="group-data-[collapsible]:block group-data-[collapsible=icon]:hidden"
          /> */}
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup className="px-0 pr-6 transition-all duration-300 ease-in-out group-data-[collapsible=icon]:pr-0">
            <SidebarMenu className="">
              {NAVIGATION_ITEMS.map((item) => {
                const isActive = item.href === pathname;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      className={`group before:[*] relative h-auto rounded-l-none rounded-r-lg px-8 py-4 text-grey-300 before:absolute before:left-0 before:h-full before:w-1 before:transition before:duration-300 before:ease-in-out hover:text-grey-100 ${isActive ? 'bg-white before:bg-green' : 'before:bg-transparent'}`}
                      isActive={isActive}
                    >
                      <Link href={item.href}>
                        <item.icon
                          size={24}
                          weight="fill"
                          className={`transition duration-300 ease-in-out ${isActive ? 'text-green' : 'text-inherit'} `}
                        />
                        <span
                          className={`hidden text-size-3 transition duration-300 ease-in-out md:block ${isActive ? 'text-grey-900' : 'text-inherit'}`}
                        >
                          {item.label}
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="py-8 transition-all duration-300 ease-in-out group-data-[collapsible=icon]:px-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={toggleSidebar}
                className="flex h-auto items-center gap-4 px-8 py-4 text-grey-300 hover:cursor-pointer hover:text-grey-100"
              >
                <ArrowFatLinesLeftIcon
                  weight="fill"
                  size={24}
                  className={`transition-all duration-300 ease-out ${open ? 'rotate-0' : 'rotate-180'}`}
                  aria-label={open ? 'Minimize Menu' : 'Expand Menu'}
                />

                <span className="hidden text-size-3 transition duration-300 ease-in-out group-data-[collapsible=icon]:hidden md:block">
                  Minimize Menu
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </div>
    </Sidebar>
  );
};

export default CustomSidebar;
