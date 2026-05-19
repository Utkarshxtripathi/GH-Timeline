import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/clerk-react";
import { RouterProvider, createBrowserRouter } from "react-router-dom";

import { DashboardPage } from "./pages/DashboardPage";
import { LandingPage } from "./pages/LandingPage";
import { SignInPage } from "./pages/SignInPage";
import { SignUpPage } from "./pages/SignUpPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <>
        <SignedIn>
          <DashboardPage />
        </SignedIn>
        <SignedOut>
          <LandingPage />
        </SignedOut>
      </>
    ),
  },
  {
    path: "/dashboard",
    element: (
      <>
        <SignedIn>
          <DashboardPage />
        </SignedIn>
        <SignedOut>
          <RedirectToSignIn />
        </SignedOut>
      </>
    ),
  },
  { path: "/sign-in/*", element: <SignInPage /> },
  { path: "/sign-up/*", element: <SignUpPage /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
