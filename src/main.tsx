import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { enableOffline } from "./lib/offline";
import "./fonts";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

enableOffline();
