import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * Link for public pages. The booking funnel renders per request, so prefetching
 * it would run the server for every visitor who merely sees a "Book" button.
 * Every other public page is static and keeps the default prefetch.
 */
export function SiteLink(props: ComponentProps<typeof NextLink>) {
  const { href } = props;
  const isBooking =
    typeof href === "string" && /^\/book(ing)?(?=[/?#]|$)/.test(href);

  return <NextLink {...props} prefetch={isBooking ? false : props.prefetch} />;
}
