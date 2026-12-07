import type { RouteObject } from "react-router-dom"
import BackendLayout from "@/views/backend/layout.tsx"
import BackendIndexPage from "@/views/backend/pages/index.tsx"
import BackendUserListPage from "@/views/backend/pages/users/list.tsx"
import BackendUserRolesPage from "@/views/backend/pages/users/roles.tsx"

export const backendRoutes: RouteObject = {
  path: "backend",
  element: <BackendLayout />,
  children: [
    {
      index: true,
      element: <BackendIndexPage />,
    },
    {
      path: "users",
      children: [
        {
          index: true,
          element: <BackendUserListPage />,
        },
        {
          path: "roles",
          element: <BackendUserRolesPage />,
        },
      ],
    },
  ],
}
