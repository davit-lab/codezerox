/** Compatibility adapter for the imported academy; no TanStack router/runtime. */
import { forwardRef, type ComponentType } from "react";
import { NavLink, useParams, useSearchParams, type LinkProps } from "react-router-dom";

type RouteOptions = {
  component: ComponentType;
  loader?: (context: { params: Record<string, string> }) => unknown;
  validateSearch?: (search: Record<string, unknown>) => any;
  head?: (...args: any[]) => any;
  notFoundComponent?: ComponentType;
};
export function createFileRoute(path: string) {
  return (options: RouteOptions) => ({
    path,
    ...options,
    useParams,
    useSearch: () => {
      const [search] = useSearchParams();
      const values = Object.fromEntries(search);
      return options.validateSearch ? options.validateSearch(values) : values;
    },
  });
}
export function notFound() { return new Error("Hacklingo page not found"); }

export function academyHref(to: string, params?: Record<string, string>, search?: Record<string, unknown>) {
  const path = to.replace(/\$([\w]+)/g, (_, name) => encodeURIComponent(params?.[name] ?? ""));
  const query = new URLSearchParams();
  Object.entries(search ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) query.set(key, String(value));
  });
  const queryString = query.toString();
  return path + (queryString ? `?${queryString}` : "");
}
type AcademyLinkProps = Omit<LinkProps, "to"> & {
  to: string;
  params?: Record<string, string>;
  search?: Record<string, unknown>;
  activeOptions?: { exact?: boolean };
  activeProps?: { className?: string };
};
export const Link = forwardRef<HTMLAnchorElement, AcademyLinkProps>(function AcademyLink(
  { to, params, search, activeOptions, activeProps, className, ...props }, ref,
) {
  return <NavLink {...props} ref={ref} to={academyHref(to, params, search)} end={activeOptions?.exact}
    className={({ isActive }) => [className, isActive ? activeProps?.className : ""].filter(Boolean).join(" ")} />;
});

export function AcademyRoutePage({ route }: { route: ReturnType<ReturnType<typeof createFileRoute>> }) {
  const params = useParams();
  let valid = true;
  try { route.loader?.({ params }); } catch { valid = false; }
  if (!valid) {
    const Missing = route.notFoundComponent;
    return Missing ? <Missing /> : <div role="alert">გვერდი ვერ მოიძებნა. <Link to="/">მთავარზე დაბრუნება</Link></div>;
  }
  const Page = route.component;
  return <Page />;
}