import { Hono } from "hono";
import { cors } from "hono/cors";
import { createRequestHandler } from "react-router";
import type { Env } from "./types/env";

// API Routes
import gptsRoutes from "./routes/gpts";
import categoriesRoutes from "./routes/categories";
import authRoutes from "./routes/auth";
import favoritesRoutes from "./routes/favorites";

// Admin API Routes
import adminGptsRoutes from "./routes/admin/gpts";
import adminCategoriesRoutes from "./routes/admin/categories";
import adminUsersRoutes from "./routes/admin/users";
import adminAnalyticsRoutes from "./routes/admin/analytics";

// Upload API Routes
import uploadRoutes from "./routes/upload";

const app = new Hono<{ Bindings: Env }>();

// CORS設定
app.use("/api/*", cors());

// Public API Routes
app.route("/api/gpts", gptsRoutes);
app.route("/api/categories", categoriesRoutes);
app.route("/api/auth", authRoutes);
app.route("/api/favorites", favoritesRoutes);

// Admin API Routes
app.route("/api/admin/gpts", adminGptsRoutes);
app.route("/api/admin/categories", adminCategoriesRoutes);
app.route("/api/admin/users", adminUsersRoutes);
app.route("/api/admin/analytics", adminAnalyticsRoutes);

// Upload API Routes
app.route("/api/upload", uploadRoutes);

// Health check
app.get("/api/health", (c) => {
	return c.json({ status: "ok", timestamp: Date.now() });
});

// React Router handler (catch-all for frontend)
app.get("*", (c) => {
	const requestHandler = createRequestHandler(
		() => import("virtual:react-router/server-build"),
		import.meta.env.MODE,
	);

	return requestHandler(c.req.raw, {
		cloudflare: { env: c.env, ctx: c.executionCtx },
	});
});

export default app;
