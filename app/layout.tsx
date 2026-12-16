import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "./style.css";
import "./editorial.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
