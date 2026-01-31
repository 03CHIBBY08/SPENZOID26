// Load environment variables from .env file
import "dotenv/config";

import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);

  // Try to listen with reusePort (helpful in some environments).
  // On some platforms (notably some Windows setups) reusePort is not supported
  // and causes an immediate error (ENOTSUP). In that case retry without it.
  const listenOptions: any = { port, host: "0.0.0.0", reusePort: true };

  const startServer = (opts: any) =>
    new Promise<void>((resolve, reject) => {
      const onError = (err: any) => {
        // remove listener to avoid leaking
        server.removeListener("error", onError);
        reject(err);
      };

      server.once("error", onError);
      server.listen(opts, () => {
        server.removeListener("error", onError);
        resolve();
      });
    });

  try {
    await startServer(listenOptions);
    log(`serving on port ${port}`);
  } catch (err: any) {
    if (err && err.code === "ENOTSUP") {
      log("reusePort not supported on this platform, retrying without reusePort");
      await startServer({ port, host: "0.0.0.0" });
      log(`serving on port ${port}`);
    } else {
      // rethrow unknown errors
      throw err;
    }
  }
})();
