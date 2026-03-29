import React from "react";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Login from "./pages/Login";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import Notes from "./pages/Notes";
import Editor from "./pages/Editor";
import Profile from "./pages/Profile";
import Security from "./pages/Security";
import ForgotPassword from "./pages/ForgotPassword";
import UserActivity from "./pages/UserActivity";

const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <Landing />,
    },
    {
      path: "/register",
      element: <Register />,
    },
    {
      path: "/login",
      element: <Login />,
    },
    {
      path: "/forgot-password",
      element: <ForgotPassword />,
    },
    {
      path: "/dashboard",
      element: <AnalyticsDashboard />,
    },
    {
      path: "/notes",
      element: <Notes />,
    },
    {
      path: "/editor",
      element: <Editor />,
    },
    {
      path: "/editor/:id",
      element: <Editor />,
    },
    {
      path: "/profile",
      element: <Profile />,
    },
    {
      path: "/security",
      element: <Security />,
    },
    {
      path: "/activity",
      element: <UserActivity />,
    },
    {
      path: "*",
      element: <Landing />,
    },
  ],
  {
    future: {
      v7_normalizeFormMethod: true,
      v7_relativeSplatPath: true,
      v7_startTransition: true,
      v7_fetcherPersist: true,
      v7_partialHydration: true,
      v7_skipActionErrorRevalidation: true,
    },
  }
);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
