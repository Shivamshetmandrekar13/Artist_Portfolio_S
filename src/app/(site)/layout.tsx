import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

/** Public pages: site navbar and footer. The admin panel has its own shell. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Navbar />
      <main style={{ paddingTop: "var(--nav-h)" }}>{children}</main>
      <Suspense fallback={<footer style={{ minHeight: "120px" }} />}>
        <Footer />
      </Suspense>
    </>
  );
}
