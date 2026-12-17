import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
// Fonts are bundled with the site (no Google Fonts request). Latin subsets only.
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/space-grotesk/latin-700.css";
import "./tokens.css";
import "./style.css";
import "./ds.css";
import "./home.css";
import App from "./app.jsx";
import { setCatalog } from "./data.js";
import { loadCatalog } from "./api.js";

// The owner area is a separate download, so shoppers never load it
const Admin = lazy(() => import("./admin.jsx"));

const root = createRoot(document.getElementById("root")!);
loadCatalog()
  .then(catalog => {
    setCatalog(catalog);
    root.render(
      <StrictMode>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/admin/*" element={<Suspense fallback={null}><Admin /></Suspense>} />
            <Route path="*" element={<App />} />
          </Routes>
        </BrowserRouter>
      </StrictMode>,
    );
  })
  .catch(() => {
    root.render(<main className="wrap shop"><div className="emptybox"><h3>The shop could not load</h3><p>Check your connection and reload the page.</p><button className="btn dark" onClick={() => location.reload()}>Reload</button></div></main>);
  });
