const express = require("express");
const router = express.Router();
const bookmarkController = require("../controllers/bookmarkController");
const { requireAuth } = require("../middleware/auth");
const { bookmarkEventValidation, bookmarkNoteValidation } = require("../middleware/validators");

router.get("/bookmarks", bookmarkController.getBookmarksPage);
router.post(
  "/bookmarks",
  requireAuth,
  bookmarkEventValidation,
  bookmarkNoteValidation,
  bookmarkController.postBookmark,
);
router.post(
  "/bookmarks/remove-event",
  requireAuth,
  bookmarkEventValidation,
  bookmarkController.postRemoveEventBookmark,
);
router.post(
  "/bookmarks/:id/edit",
  requireAuth,
  bookmarkNoteValidation,
  bookmarkController.postEditBookmark,
);
router.post(
  "/bookmarks/:id/delete",
  requireAuth,
  bookmarkController.postDeleteBookmark,
);
router.get("/about", bookmarkController.getAboutPage);

module.exports = router;
