import React from "react";
import ReactDOM from "react-dom/client";

import { App } from "./App";
import { initSentry } from "./lib/sentry";
import { AppProviders } from "./providers/AppProviders";
import "./index.css";

initSentry();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </React.StrictMode>,
);
