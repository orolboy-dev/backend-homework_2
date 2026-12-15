import crypto from "crypto";

// 1. Har bir so'rovga X-Request-Id qo'shuvchi middleware
export function requestContext(req, res, next) {
  const requestId = crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}

// 2. Content-Type: application/json ekanini tekshiruvchi middleware
export function requireJson(req, res, next) {
  if (!req.is("application/json")) {
    return res.status(415).json({
      error: "Unsupported Media Type: Content-Type application/json bo'lishi kerak",
    });
  }
  return next();
}

// 3. ASOSIY VAZIFA: title ni tekshiruvchi middleware
export function validatePreview(req, res, next) {
  const { title } = req.body ?? {};

  if (typeof title !== "string" || title.trim().length === 0) {
    return res.status(422).json({
      error: "Validation Error: title bo'sh bo'lmagan matn (string) bo'lishi kerak",
    });
  }

  res.locals.preview = { title: title.trim() };
  return next();
}