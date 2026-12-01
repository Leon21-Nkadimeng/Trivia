const { rateLimit } = require("express-rate-limit");

const limiter = rateLimit({
    limit: 3,
    windowMs: 5000,
    message: "We have received too many requests from this IP. Please try after one hour",
    legacyHeaders:false,
    standardHeaders: false
});

module.exports = limiter;