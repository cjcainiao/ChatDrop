import { Outlet } from "react-router-dom"

export default function HomeLayout() {
  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col">
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
