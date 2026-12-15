import {
  ArrowsDownUpIcon,
  ChartDonutIcon,
  HouseIcon,
  ReceiptIcon,
  TipJarIcon,
} from "@phosphor-icons/react/ssr";

export const NAVIGATION_ITEMS = [
  {
    href: "/",
    label: "Overview",
    icon: HouseIcon,
  },
  {
    href: "/transactions",
    label: "Transactions",
    icon: ArrowsDownUpIcon,
  },
  {
    href: "/budgets",
    label: "Budgets",
    icon: ChartDonutIcon,
  },
  {
    href: "/pots",
    label: "Pots",
    icon: TipJarIcon,
  },
  {
    href: "/recurring-bills",
    label: "Recurring Bills",
    icon: ReceiptIcon,
  },
];
