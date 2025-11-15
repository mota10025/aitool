import { Hono } from "hono";
import { cors } from "hono/cors";
import { createRequestHandler } from "react-router";
import type { Env } from "./types/env";

// API Routes
import gptsRoutes from "./routes/gpts";
import categoriesRoutes from "./routes/categories";
import authRoutes from "./routes/auth";
import favoritesRoutes from "./routes/favorites";

const app = new Hono<{ Bindings: Env }>();

// CORS設定
app.use("/api/*", cors());

// API Routes
app.route("/api/gpts", gptsRoutes);
app.route("/api/categories", categoriesRoutes);
app.route("/api/auth", authRoutes);
app.route("/api/favorites", favoritesRoutes);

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
