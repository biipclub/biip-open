import { useRouter } from "@tanstack/react-router";
import { forwardRef } from "react";

export function useGo() {
  const router = useRouter();
  return (href: string) => router.history.push(href);
}

type Props = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string };

export const Href = forwardRef<HTMLAnchorElement, Props>(function Href({ href, onClick, onMouseEnter, onFocus, ...rest }, ref) {
  const router = useRouter();
  const preload = () => {
    router.preloadRoute({ to: href } as never).catch(() => {});
  };
  return (
    <a
      ref={ref}
      href={href}
      onMouseEnter={(e) => (preload(), onMouseEnter?.(e))}
      onFocus={(e) => (preload(), onFocus?.(e))}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        router.history.push(href);
      }}
      {...rest}
    />
  );
});
