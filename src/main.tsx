import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./style.css";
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
        <BrowserRouter>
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
