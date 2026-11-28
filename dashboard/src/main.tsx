import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { KiranaDashboard } from "./KiranaDashboard";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <KiranaDashboard />
  </StrictMode>,
);
