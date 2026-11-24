const { randomBytes, timingSafeEqual } = require("crypto");

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
const tokenPattern = /^[a-f0-9]{64}$/;

function protectForms(req, res, next) {
  res.set("Cache-Control", "private, no-store");
  if (safeMethods.has(req.method)) {
    if (!req.session.csrfToken) req.session.csrfToken = randomBytes(32).toString("hex");
    res.locals.csrfToken = req.session.csrfToken;
    return next();
  }

  const token = req.body?._csrf;
  const expected = req.session.csrfToken;
  if (!expected || typeof token !== "string" || !tokenPattern.test(token) ||
      !timingSafeEqual(Buffer.from(token, "hex"), Buffer.from(expected, "hex"))) {
    res.locals.csrfToken = expected;
    return res.status(403).render("error", {
      title: "Form expired — AnimoEvents",
      message: "Reopen the form and try again.",
    });
  }

  res.locals.csrfToken = expected;
  return next();
}

module.exports = { protectForms };
