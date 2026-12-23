import "@fontsource-variable/inter/index.css";
import "./globals.css";
import "./auth.css";
import "@fontsource-variable/fraunces/index.css";
import "./campus.css";

export const metadata = {
  title: "CampusFlow | Campus events",
  description:
    "Discover campus events, save favorites and manage your registrations.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
