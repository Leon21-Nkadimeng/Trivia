const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateIdempotencyKey(req, res, next) {
  const idempotencyKey = req.get("Idempotency-Key");

  if(!idempotencyKey) {
    return res.status(400).json({
      message: "Idempotency-Key header is required"
    });
  }

  // check whether the value is a valid uuid v4
  if(!UUID_V4_REGEX.test(idempotencyKey)) {
    return res.status(400).json({
      message: "Invalid Idempotency-Key format"
    });
  }

  // Make the validated key available to subsequent middlware and to the controller
  req.idempotencyKey = idempotencyKey;

  next();
}

module.exports = {validateIdempotencyKey};