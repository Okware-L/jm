// The root layout already provides <html> and <body>; this layout must not repeat them.
export default function BlogLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
