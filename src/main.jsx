import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { initBackend } from "./backend/index.js";
import App from "./App.jsx";

initBackend().then(() => {
  createRoot(document.getElementById("root")).render(<App />);
});
