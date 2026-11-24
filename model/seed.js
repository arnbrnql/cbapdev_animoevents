/**
 * Database Seeder (model/seed.js)
 * Run npm run seed -- --check to check the demo database before loading fixtures.
 */
const { randomBytes } = require("crypto");
const {
  connectDB,
  disconnectDB,
  localDemoDatabaseProblem,
} = require("./db");

const DEMO_PASSWORD = "AnimoPass123!";
const SEED_MARKER_COLLECTION = "demo_seed_runs";
const OCCUPIED_MESSAGE =
  "The demo database already contains data. Use a fresh demo database name before retrying.";
const hostedCredentials = new Map([
  ["u1", "HOSTED_STUDENT_PASSWORD"],
  ["u3", "HOSTED_FACULTY_PASSWORD"],
  ["u6", "HOSTED_ORGANIZER_PASSWORD"],
]);

class SeedError extends Error {}

function normalizeAvatarPath(rawPath) {
  if (!rawPath) return "/images/avatar-u1.svg";
  return String(rawPath).replace(/^\.\//, "/");
}

function hostedDatabaseProblem() {
  let uri;
  try {
    uri = new URL(process.env.MONGODB_URI);
  } catch {
    return "Enter a MongoDB Atlas URI with an explicit database name.";
  }
  if (!/^\/animoevents_hosted(?:_[a-z0-9_]+)?$/.test(uri.pathname)) {
    return "Use a dedicated animoevents_hosted database or animoevents_hosted_<suffix>.";
  }
  const atlas = uri.protocol === "mongodb+srv:" && uri.hostname.endsWith(".mongodb.net");
  const loopback = uri.protocol === "mongodb:" && ["localhost", "127.0.0.1", "[::1]"].includes(uri.hostname);
  const disablesTls = [...uri.searchParams].some(function ([key, value]) {
    return ["tls", "ssl"].includes(key.toLowerCase()) && value.toLowerCase() === "false";
  });
  if ((!atlas && !loopback) || (atlas && disablesTls) || uri.hash) {
    return "Use an Atlas mongodb+srv:// URI with TLS or a dedicated loopback test database.";
  }
  return null;
}

function hostedPasswordSource() {
  const passwords = new Map();
  for (const [id, variable] of hostedCredentials) {
    const password = process.env[variable] || "";
    const bytes = Buffer.byteLength(password, "utf8");
    if (bytes < 20 || bytes > 72 || password.includes("\0")) {
      throw new SeedError(`Set ${variable} to a private randomly generated password of 20–72 UTF-8 bytes.`);
    }
    passwords.set(id, password);
  }
  if (new Set(passwords.values()).size !== passwords.size) {
    throw new SeedError("Choose a different hosted demo password for each role.");
  }
  return function (user) {
    return passwords.get(user.id) || randomBytes(24).toString("base64url");
  };
}

function checkSeedConfiguration(showStatus, hosted) {
  const checks = hosted ? {
    NODE_ENV: process.env.NODE_ENV === "production" ? null : "Set to production.",
    DEMO_MODE: process.env.DEMO_MODE === "true" ? "Set to false." : null,
    MONGODB_URI: hostedDatabaseProblem(),
  } : {
    NODE_ENV: process.env.NODE_ENV === "development" ? null : "Set to development.",
    DEMO_MODE: process.env.DEMO_MODE === "true" ? null : "Set to true.",
    MONGODB_URI: localDemoDatabaseProblem(),
  };
  const entries = Object.entries(checks);
  const failed = entries.some(function ([, problem]) {
    return problem !== null;
  });
  if (failed || showStatus) {
    for (const [name, problem] of entries) {
      console.log(problem ? `Fix ${name}: ${problem}` : `OK ${name}`);
    }
  }
  if (failed) {
    throw new SeedError(
      "Check .env and any terminal environment variables. Terminal settings take precedence.",
    );
  }
}

async function connectEmptyDemoDatabase(hosted) {

  let connection;
  try {
    connection = await connectDB({
      ...(!hosted && { directConnection: true }),
      autoCreate: false,
      autoIndex: false,
      serverSelectionTimeoutMS: 5000,
    });
  } catch {
    throw new SeedError(
      hosted
        ? "Could not reach the hosted demo database. Check the connection string, permissions, and network access."
        : "Could not connect to the local MongoDB server. Confirm MongoDB is running and the configured port is correct.",
    );
  }

  const db = connection.db;
  let populated;
  try {
    const collections = await db.listCollections({}, { nameOnly: true }).toArray();
    populated = await Promise.all(
      collections.map(({ name }) =>
        db.collection(name).findOne({}, { projection: { _id: 1 } }),
      ),
    );
  } catch {
    throw new SeedError(
      "Could not confirm that the demo database is empty. Check database access.",
    );
  }
  if (populated.some(Boolean)) throw new SeedError(OCCUPIED_MESSAGE);
  return db;
}

async function seedDatabase(db, passwordForUser) {
  const User = require("./User");
  const Event = require("./Event");
  const Bookmark = require("./Bookmark");
  const { usersData, eventsData, bookmarksData } = require("./seedData");

  // A unique marker prevents two seed processes from writing fixtures together.
  try {
    await db.collection(SEED_MARKER_COLLECTION).insertOne({ _id: "initial-seed" });
  } catch (err) {
    if (err.code === 11000) throw new SeedError(OCCUPIED_MESSAGE);
    throw err;
  }

  await User.createIndexes();
  await Bookmark.createIndexes();

  // 1. Seed 14 Users via .save() so userSchema.pre('save') hashes passwords with bcrypt
  const userMap = {};
  for (let i = 0; i < usersData.length; i++) {
    const u = usersData[i];
    const userDoc = new User({
      displayName: u.displayName,
      email: u.email,
      password: passwordForUser(u),
      role: u.role,
      academicLevel: u.role === "Student" ? u.academicLevel : "N/A",
      college: u.college,
      department: u.department,
      campus: u.campus,
      bio: u.bio || "",
      profilePic: normalizeAvatarPath(u.profilePic),
      createdAt: new Date("2026-10-01T09:00:00+08:00"),
    });
    const savedUser = await userDoc.save();
    userMap[u.id] = savedUser;
  }

  // 2. Seed 12 Events with resolved ObjectIds and organizerName
  const eventMap = {};
  for (let i = 0; i < eventsData.length; i++) {
    const ev = eventsData[i];
    const organizerDoc = userMap[ev.organizer];
    if (!organizerDoc) {
      throw new Error(
        `Unknown organizer seed ID "${ev.organizer}" on event "${ev.id}"`,
      );
    }

    const attendeeObjectIds = (ev.attendees || []).map(function (seedUserId) {
      const attDoc = userMap[seedUserId];
      if (!attDoc) {
        throw new Error(
          `Unknown attendee seed ID "${seedUserId}" on event "${ev.id}"`,
        );
      }
      return attDoc._id;
    });

    const mappedUpdates = (ev.updates || []).map(function (upd) {
      const authorDoc = userMap[upd.author];
      if (!authorDoc) {
        throw new Error(
          `Unknown update author seed ID "${upd.author}" on event "${ev.id}"`,
        );
      }
      return {
        author: authorDoc._id,
        authorName: upd.authorName || authorDoc.displayName,
        authorRole: upd.authorRole || authorDoc.role,
        content: upd.content,
        isOfficialUpdate: Boolean(upd.isOfficialUpdate),
        postedAt: upd.postedAt,
      };
    });

    const savedEvent = await Event.create({
      title: ev.title,
      category: ev.category,
      date: ev.date,
      time: ev.time,
      endTime: ev.endTime || "",
      venue: ev.venue,
      description: ev.description,
      organizer: organizerDoc._id,
      organizerName: ev.organizerName || organizerDoc.displayName,
      isPublic: Boolean(ev.isPublic),
      targetRoles: ev.targetRoles || [],
      targetAcademicLevels: ev.targetAcademicLevels || [],
      targetColleges: ev.targetColleges || [],
      targetDepartments: ev.targetDepartments || [],
      targetCampuses: ev.targetCampuses || [],
      status: ev.status || "Open",
      maxCapacity: ev.maxCapacity,
      attendees: attendeeObjectIds,
      updates: mappedUpdates,
      createdAt: new Date(ev.createdAt),
    });

    eventMap[ev.id] = savedEvent;
  }

  // 3. Seed 18 Bookmarks with resolved user and event ObjectIds
  for (let i = 0; i < bookmarksData.length; i++) {
    const bm = bookmarksData[i];
    const userDoc = userMap[bm.user];
    const eventDoc = eventMap[bm.event];
    if (!userDoc || !eventDoc) {
      throw new Error(
        `Invalid bookmark mapping for user "${bm.user}" and event "${bm.event}"`,
      );
    }

    await Bookmark.create({
      user: userDoc._id,
      event: eventDoc._id,
      personalNote: bm.personalNote || "",
      createdAt: bm.createdAt,
    });
  }

  console.log(
    `Seed complete: ${Object.keys(userMap).length} users, ${
      Object.keys(eventMap).length
    } events, ${bookmarksData.length} bookmarks.`,
  );
}

async function runSeed(args, hosted = false) {
  const checkOnly = args.length === 1 && args[0] === "--check";
  if (args.length && !checkOnly) {
    console.error(`Usage: npm run ${hosted ? "seed:hosted" : "seed"} [-- --check]`);
    process.exitCode = 2;
    return;
  }

  try {
    checkSeedConfiguration(checkOnly, hosted);
    const passwordForUser = hosted ? hostedPasswordSource() : user => user.password || DEMO_PASSWORD;
    const db = await connectEmptyDemoDatabase(hosted);
    if (checkOnly) {
      console.log("The demo database is empty and ready. No data written.");
      return;
    }
    await seedDatabase(db, passwordForUser);
  } catch (err) {
    const message =
      err instanceof SeedError
        ? err.message
        : "The seed did not finish. Choose a fresh demo database name before retrying.";
    console.error("Database seed failed: " + message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const hosted = args[0] === "--hosted";
  if (hosted) args.shift();
  runSeed(args, hosted).catch(function () {
    console.error("Could not close the seed database connection.");
    process.exitCode = 1;
  });
}
