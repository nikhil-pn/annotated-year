import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { SiteFooter, SiteHeader } from "./components/Chrome";
import Landing from "./pages/Landing";

const Make = lazy(() => import("./pages/Make"));
const Press = lazy(() => import("./pages/Press"));
const EditionPage = lazy(() => import("./pages/EditionPage"));
const Receipt = lazy(() => import("./pages/Receipt"));
const Commons = lazy(() => import("./pages/Commons"));
const How = lazy(() => import("./pages/How"));
const NotFound = lazy(() => import("./pages/NotFound"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <ScrollToTop />
      <SiteHeader />
      <main id="main">
        <Suspense
          fallback={
            <div className="state">
              <p className="label press-dots">Fetching the page</p>
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/make" element={<Make />} />
            <Route path="/press/:slug" element={<Press />} />
            <Route path="/e/:slug" element={<EditionPage />} />
            <Route path="/e/:slug/receipt" element={<Receipt />} />
            <Route path="/commons" element={<Commons />} />
            <Route path="/how" element={<How />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
