import { Outlet, createBrowserRouter } from "react-router-dom"
import HomePage from "../pages/home.tsx"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Outlet />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
    ],
  },
])
