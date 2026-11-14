import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import { ThirdwebProvider } from "thirdweb/react";
import { StateContextProvider } from "./context/index";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <ThirdwebProvider activeChain="sepolia" autoConnect>
    <React.StrictMode>
      <StateContextProvider>
        <BrowserRouter>
          <App />
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: { background: '#1c1c24', color: '#fff', border: '1px solid #3a3a43' },
              success: { iconTheme: { primary: '#1dc071', secondary: '#fff' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
            }}
          />
        </BrowserRouter>
      </StateContextProvider>
    </React.StrictMode>
  </ThirdwebProvider>
);
