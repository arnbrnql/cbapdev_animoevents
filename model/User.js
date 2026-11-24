/**
 * User Mongoose Schema & Model (model/User.js)
 * Enforces DLSU institutional affiliation rules and bcrypt password hashing.
 */
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const {
  ROLES,
  ACADEMIC_LEVELS,
  COLLEGE_CODES,
  ALL_DEPARTMENT_CODES,
  CAMPUSES,
  MAX_PASSWORD_BYTES,
  PROFILE_AVATAR_PATTERN,
  validateAffiliationCombination,
} = require("./constants");

const SALT_WORK_FACTOR = 10;

const userSchema = new mongoose.Schema({
  displayName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^[^\s@]+@dlsu\.edu\.ph$/i,
      "Please provide a valid @dlsu.edu.ph email address.",
    ],
  },
  password: {
    type: String,
    required: true,
    minlength: 8,
    validate: {
      validator: value => typeof value === "string" && Buffer.byteLength(value, "utf8") <= MAX_PASSWORD_BYTES,
      message: "Password must be at most 72 bytes.",
    },
    select: false,
  },
  role: {
    type: String,
    enum: ROLES,
    required: true,
  },
  academicLevel: {
    type: String,
    enum: ACADEMIC_LEVELS,
    default: "N/A",
    required: true,
  },
  college: {
    type: String,
    enum: COLLEGE_CODES,
    required: true,
  },
  department: {
    type: String,
    enum: ALL_DEPARTMENT_CODES,
    default: "N/A",
    required: true,
  },
  campus: {
    type: String,
    enum: CAMPUSES,
    required: true,
  },
  bio: {
    type: String,
    default: "",
    trim: true,
    maxlength: 300,
  },
  profilePic: {
    type: String,
    default: "/images/avatar-u1.svg",
    trim: true,
    match: [PROFILE_AVATAR_PATTERN, "Choose one of the available profile avatars."],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  nameSyncPending: Boolean,
  deleting: Boolean,
  hostedEventIdsToDelete: {
    type: [mongoose.Schema.Types.ObjectId],
    default: undefined,
  },
});

userSchema.pre("validate", function () {
  if (!COLLEGE_CODES.includes(this.college)) return;
  const errors = validateAffiliationCombination(this.role, this.academicLevel, this.college, this.department);
  if (errors.length > 0) this.invalidate("department", errors.join(" "));
});

userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, SALT_WORK_FACTOR);
  }
});

userSchema.method("comparePassword", async function (candidatePassword) {
  if (typeof candidatePassword !== "string" || Buffer.byteLength(candidatePassword, "utf8") > MAX_PASSWORD_BYTES) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
});

module.exports = mongoose.model("User", userSchema);
