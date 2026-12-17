import "./globals.css";
export const metadata = { title: "Crystal People (Lite)", description: "Monthly performance check-ins for a team of 20" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
