import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { maybeRedirectSamsungToChrome } from "./lib/samsungRedirect";

maybeRedirectSamsungToChrome();

createRoot(document.getElementById("root")!).render(<App />);
