const crypto = require("crypto");
const { hashAttempt } = require("../utils/trivia.utils");
const { getIdempotencyRecord } = require("../services/trivia.service");

async function validateRequestIdempotency(req, res, next) {
  try {
    const hash = hashAttempt(req.body);

    const idempotency = await getIdempotencyRecord(
      req.idempotencyKey
    );

    if (!idempotency) {
      req.payloadHash = hash;
      return next();
    }

    console.log(" ")
    console.log(" ")
    console.log(" ")

    console.log(`Incoming key: ${req.idempotencyKey} \nIncoming Hash: ${hash}`);
    console.log(`Existing key: ${idempotency.IdempotencyKey} \nExisting Hash: ${idempotency.RequestHash}`);

    console.log(" ")
    console.log(" ")
    console.log(" ")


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