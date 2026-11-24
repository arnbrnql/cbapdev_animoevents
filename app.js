require("dotenv").config();

const path = require("path");
const { randomBytes } = require("crypto");
const express = require("express");
const session = require("express-session");
const { engine } = require("express-handlebars");
const { MongoStore } = require("connect-mongo");
const mongoose = require("mongoose");

const { connectDB, isLocalDemoDatabase } = require("./model/db");
const User = require("./model/User");
const Bookmark = require("./model/Bookmark");
const { loadCurrentUser, serializeMutations } = require("./middleware/auth");
const { protectForms } = require("./middleware/csrf");
const { finishPendingAccountChanges } = require("./controllers/authUserController");

const authUserRoutes = require("./routes/authUserRoutes");
const eventRoutes = require("./routes/eventRoutes");
const discoveryRoutes = require("./routes/discoveryRoutes");
const bookmarkRoutes = require("./routes/bookmarkRoutes");

const app = express();
const port = Number(process.env.PORT || 3000);
const production = process.env.NODE_ENV === "production";
const demoMode =
  process.env.NODE_ENV === "development" &&
  process.env.DEMO_MODE === "true" &&
  isLocalDemoDatabase();
const host = demoMode ? "127.0.0.1" : process.env.HOST || (production ? "0.0.0.0" : "127.0.0.1");
const sessionSecret = process.env.SESSION_SECRET?.trim();

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Set PORT to an integer from 1 to 65535.");
}
if (production && (!sessionSecret || sessionSecret.length < 32)) {
  throw new Error("Set a random SESSION_SECRET of at least 32 characters in production.");
}
if (production && !process.env.MONGODB_URI?.trim()) {
  throw new Error("Set MONGODB_URI before starting in production.");
}
if (production) app.set("trust proxy", 1);
app.disable("x-powered-by");
app.locals.demoMode = demoMode;
const views = path.join(__dirname, "views");
const eventCovers = new Map([
  ["Seminar", "seminar"],
  ["Workshop", "workshop"],
  ["Bazaar", "bazaar"],
  ["Competition", "competition"],
]);
app.engine("hbs", engine({
  extname: ".hbs",
  layoutsDir: path.join(views, "layouts"),
  partialsDir: path.join(views, "partials"),
  helpers: {
    eq(a, b) {
      return String(a) === String(b);
    },
    neq(a, b) {
      return String(a) !== String(b);
    },
    includes(values, value) {
      return Array.isArray(values) && values.some(function (item) {
        return String(item) === String(value);
      });
    },
    eventCover(category) {
      return `/images/events/${eventCovers.get(category) || "campus-event"}.webp`;
    },
  },
}));
app.set("view engine", "hbs");
app.set("views", views);

app.use(function (req, res, next) {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
  });
  next();
});

// Serve static assets from public/ and shared constants from model/constants.js
app.use(express.static(path.join(__dirname, "public")));
app.get("/vendor/bootstrap.min.css", function (req, res) {
  res.sendFile(require.resolve("bootstrap/dist/css/bootstrap.min.css"));
});
app.get("/vendor/bootstrap.bundle.min.js", function (req, res) {
  res.sendFile(require.resolve("bootstrap/dist/js/bootstrap.bundle.min.js"));
});
app.get("/model/constants.js", function (req, res) {
  res.sendFile(path.join(__dirname, "model", "constants.js"));
});
app.get("/healthz", function (req, res) {
  const ready = mongoose.connection.readyState === 1;
  res.set("Cache-Control", "no-store").status(ready ? 200 : 503).json({ ready });
});

const sessionOptions = {
  secret: sessionSecret || randomBytes(32).toString("hex"),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: production,
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
};
let sessionMiddleware = production ? null : session(sessionOptions);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(serializeMutations);
app.use(function (req, res, next) {
  sessionMiddleware(req, res, next);
});
app.use(protectForms);

// Load the signed-in user from the session.
app.use(loadCurrentUser);

// Mount modular MVC routes
app.use("/", authUserRoutes);
app.use("/", discoveryRoutes);
app.use("/", bookmarkRoutes);
app.use("/", eventRoutes);

// 404 handler
app.use(function (req, res) {
  res.status(404).render("error", {
    title: "Page Not Found — AnimoEvents",
    message: "The requested page could not be found.",
  });
});

// Error handler
app.use(function (err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.status === 400 || err.status === 413) {
    return res.status(err.status).render("error", {
      title: "Invalid Request — AnimoEvents",
      message: err.status === 413 ? "The submitted form is too large." : "The request could not be read.",
    });
  }
  console.error("AnimoEvents could not process a request.");
  res.status(500).render("error", {
    title: "Server Error — AnimoEvents",
    message: "An unexpected error occurred. Please try again.",
  });
});

async function startServer() {
  try {
    const connection = await connectDB({ serverSelectionTimeoutMS: 10000 });
    await Promise.all([User.init(), Bookmark.init()]);
    await finishPendingAccountChanges();
    if (production) {
      await connection.db.collection("sessions").createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
      const store = MongoStore.create({
        client: connection.getClient(),
        dbName: connection.name,
        autoRemove: "disabled", // The database TTL index was initialized above.
      });
      sessionMiddleware = session({ ...sessionOptions, store });
    }
    const server = app.listen(port, host, function () {
      console.log("AnimoEvents server listening on http://localhost:" + port);
    });
    server.on("error", function () {
      console.error("AnimoEvents could not listen on the configured host and port.");
      process.exit(1);
    });
  } catch (err) {
    console.error("AnimoEvents could not prepare MongoDB. Check the connection settings and ensure there are no duplicate users or bookmarks.");
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
