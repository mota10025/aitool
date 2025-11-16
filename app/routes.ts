import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
  // Public routes (with default layout)
  layout("routes/layout.tsx", [
    index("routes/home.tsx"),
    route("gpts/:id", "routes/gpts.$id.tsx"),
    route("mypage", "routes/mypage.tsx"),
  ]),

  // Admin login (no layout)
  route("admin/login", "routes/admin.login.tsx"),

  // Admin routes (nested under /admin path)
  route("admin", "routes/admin.tsx", [
    index("routes/admin.index.tsx"),
    route("gpts", "routes/admin.gpts.index.tsx"),
    route("gpts/new", "routes/admin.gpts.new.tsx"),
    route("gpts/:id", "routes/admin.gpts.$id.tsx"),
    route("categories", "routes/admin.categories.tsx"),
    route("users", "routes/admin.users.index.tsx"),
    route("users/:id", "routes/admin.users.$id.tsx"),
    route("analytics", "routes/admin.analytics.tsx"),
  ]),
] satisfies RouteConfig;
