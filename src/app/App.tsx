import { RouterProvider } from "react-router-dom";
import { AuthProvider } from "./AuthProvider";
import { AppProviders } from "./providers";
import { router } from "./router";

export function App() {
  return (
    <AuthProvider>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </AuthProvider>
  );
}
