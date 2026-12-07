import type { RouteObject } from "react-router-dom"
import HomeLayout from "@/views/home/layout.tsx"
import HomePage from "@/views/home/pages/index.tsx"

export const homeRoutes: RouteObject = {
  path: "/",
  element: <HomeLayout />,
  children: [
    {
      index: true,
      element: <HomePage />,
    },
  ],
}
