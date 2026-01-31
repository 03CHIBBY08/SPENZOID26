import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
    },
  });
}

// Authentication middleware will attach user to req object
declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      userId: string;
      email?: string;
    };
  }
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());

  // Simple demo user for development
  // In production, you would implement proper login/registration
  app.use(async (req, res, next) => {
    if (!req.session.userId) {
      // Create or get a demo user
      const demoUserId = "demo-user-1";
      const demoEmail = "demo@spenzoid.app";
      
      // Ensure user exists in database
      try {
        await storage.upsertUser({
          id: demoUserId,
          email: demoEmail,
          firstName: "Demo",
          lastName: "User",
        });
      } catch (error) {
        console.error("Error creating demo user:", error);
      }
      
      req.session.userId = demoUserId;
    }
    
    req.user = {
      userId: req.session.userId as string,
      email: req.session.email as string | undefined,
    };
    
    next();
  });

  // Auth routes
  app.get("/api/login", async (req, res) => {
    // For now, auto-login with demo user
    // In production, implement proper login flow
    const demoUserId = "demo-user-1";
    const demoEmail = "demo@spenzoid.app";
    
    try {
      await storage.upsertUser({
        id: demoUserId,
        email: demoEmail,
        firstName: "Demo",
        lastName: "User",
      });
      
      req.session.userId = demoUserId;
      req.session.email = demoEmail;
      
      res.json({ message: "Logged in", userId: demoUserId });
    } catch (error) {
      console.error("Error during login:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.get("/api/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out" });
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  if (!req.user || !req.user.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};
