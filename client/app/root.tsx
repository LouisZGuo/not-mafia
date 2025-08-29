import type { ReactNode } from 'react';
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <html>
        <head>
          <title>Chat Room Demo</title>
          <link rel='icon' href='/logo.svg' />
          <link rel='stylesheet' href='/styles/global.css' />
          <meta
            name='viewport'
            content='width=device-width, initial-scale=1.0'
          ></meta>
          <Meta />
          <Links />
        </head>
        <body>
          {children}
          <ScrollRestoration />
          <Scripts />
        </body>
      </html>
    </>
  );
}

export default function App() {
  return (
    <>
      <Outlet />
    </>
  );
}

export function HydrateFallback() {
  return (
    <>
      <p>Loading...</p>
    </>
  );
}
