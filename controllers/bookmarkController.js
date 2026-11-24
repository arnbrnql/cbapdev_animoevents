/**
 * Saved Bookmarks & About Page Controller (controllers/bookmarkController.js)
 */
const mongoose = require("mongoose");
const Event = require("../model/Event");
const User = require("../model/User");
const getReturnPath = require("./returnPath");
const Bookmark = require("../model/Bookmark");
const { extractValidationErrors } = require("../middleware/validators");
const {
  syncEventLifecycles,
  isGrandfatheredAttendee,
  canUserViewEvent,
  getStatusBadgeClass,
} = require("./eventController");

async function renderBookmarksPage(req, res, { editId, draft, noteError } = {}) {
  await syncEventLifecycles();
  const user = req.currentUser;
  let bookmarks = [];

  if (user) {
    const savedBookmarks = await Bookmark.find({ user: user._id })
      .populate("event")
      .sort({ _id: -1 })
      .lean();

    bookmarks = savedBookmarks.map(function (bookmark) {
      const event = bookmark.event;
      const visible = Boolean(event) && canUserViewEvent(user, event);
      const editing = String(bookmark._id) === editId;

      return {
        _id: bookmark._id,
        personalNote: bookmark.personalNote,
        createdAt: bookmark.createdAt,
        editing,
        noteDraft: editing ? (draft ?? bookmark.personalNote) : undefined,
        noteError: editing ? noteError : undefined,
        eligibilityChanged: visible && isGrandfatheredAttendee(user, event),
        event: visible
          ? { ...event, statusBadgeClass: getStatusBadgeClass(event.status) }
          : null,
      };
    });
  }

  return res.render("bookmarks", {
    title: "Saved Event Bookmarks — AnimoEvents",
    activeNav: "bookmarks",
    bookmarks,
    bookmarkCount: bookmarks.length,
  });
}

async function getBookmarksPage(req, res, next) {
  try {
    return await renderBookmarksPage(req, res, { editId: req.query.edit });
  } catch (err) {
    next(err);
  }
}

async function postBookmark(req, res, next) {
  try {
    const user = req.currentUser;
    const eventId = req.body.eventId;
    const valErrors = extractValidationErrors(req);
    if (valErrors.length > 0) {
      return res.status(400).render("error", {
        title: "Invalid Bookmark Note — AnimoEvents",
        message: valErrors.join(" "),
      });
    }

    const personalNote = String(req.body.personalNote || "")
      .trim()
      .slice(0, 250);

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.redirect("/bookmarks");
    }

    const ev = await Event.findById(eventId).lean();
    if (!ev || !canUserViewEvent(user, ev)) {
      return res.redirect("/bookmarks");
    }

    const identity = { user: user._id, event: ev._id };
    try {
      await Bookmark.updateOne(identity, { $setOnInsert: { personalNote } }, {
        upsert: true,
        runValidators: true,
      });
    } catch (err) {
      // Two saves for the same pair can race on the unique index.
      if (err.code !== 11000) throw err;
    }

    const [eventExists, userExists] = await Promise.all([
      Event.exists({ _id: ev._id }),
      User.exists({ _id: user._id }),
    ]);
    if (!eventExists || !userExists) await Bookmark.deleteOne(identity);

    return res.redirect(getReturnPath(req.body.returnTo, "/bookmarks"));
  } catch (err) {
    return next(err);
  }
}

async function postEditBookmark(req, res, next) {
  try {
    const user = req.currentUser;
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.redirect("/bookmarks");
    }

    const valErrors = extractValidationErrors(req);
    if (valErrors.length > 0) {
      const ownedBookmark = await Bookmark.exists({
        _id: req.params.id,
        user: user._id,
      });
      if (!ownedBookmark) return res.redirect("/bookmarks");

      return await renderBookmarksPage(req, res.status(400), {
        editId: String(ownedBookmark._id),
        draft: typeof req.body.personalNote === "string" ? req.body.personalNote : "",
        noteError: valErrors.join(" "),
      });
    }

    const result = await Bookmark.updateOne(
      { _id: req.params.id, user: user._id },
      { $set: { personalNote: String(req.body.personalNote || "").trim() } },
      { runValidators: true },
    );
    const anchor = result.matchedCount ? `#bookmark-note-edit-${req.params.id.toLowerCase()}` : "";
    return res.redirect("/bookmarks" + anchor);
  } catch (err) {
    return next(err);
  }
}

async function postDeleteBookmark(req, res, next) {
  try {
    const user = req.currentUser;
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.redirect("/bookmarks");
    }

    await Bookmark.deleteOne({ _id: req.params.id, user: user._id });
    return res.redirect("/bookmarks");
  } catch (err) {
    return next(err);
  }
}

async function postRemoveEventBookmark(req, res, next) {
  try {
    const eventId = req.body.eventId;
    if (typeof eventId === "string" && mongoose.Types.ObjectId.isValid(eventId)) {
      await Bookmark.deleteOne({ user: req.currentUser._id, event: eventId });
    }
    return res.redirect(getReturnPath(req.body.returnTo, "/bookmarks"));
  } catch (err) {
    return next(err);
  }
}

function getAboutPage(req, res) {
  res.render("about", {
    title: "About AnimoEvents — CBAPDEV Group 4",
    activeNav: "about",
  });
}

module.exports = {
  getBookmarksPage,
  postBookmark,
  postEditBookmark,
  postDeleteBookmark,
  postRemoveEventBookmark,
  getAboutPage,
};
