import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TransitOps - Smart Transport Operations Platform",
  description: "TransitOps digitizes vehicle, driver, dispatch, maintenance, and expense management while enforcing business rules and providing operational insights.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
