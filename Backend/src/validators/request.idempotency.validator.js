const { getIdempotencyRecord } = require("../services/trivia.service");

async function validateRequestIdempotency(hashPayload, req, res, next) {
  try {
    const hash = hashPayload(req.body);

    const idempotency = await getIdempotencyRecord(
      req.idempotencyKey
    );

    if (!idempotency) {
      req.payloadHash = hash;
      return next();
    }


    if (idempotency.RequestHash !== hash) {
      return res.status(409).json({
        message: "Idempotency key has already been used for a different request"
      });
    }

    return res
      .status(idempotency.ResponseStatus)
      .json(idempotency.ResponseBody);

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error"
    });
  }
}

module.exports = { validateRequestIdempotency };