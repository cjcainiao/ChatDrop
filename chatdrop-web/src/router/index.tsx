import { Outlet, createBrowserRouter } from "react-router-dom"
import { homeRoutes } from "@/router/home.tsx"
import { backendRoutes } from "@/router/backend.tsx"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Outlet />,
    children: [
      homeRoutes,
      backendRoutes,
    ],
  },
])
