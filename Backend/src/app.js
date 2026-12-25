const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const limiter = require("../src/middleware/rate.limiter.middleware");

const triviaRoutes = require("./routes/trivia.routes");

const app = express();

// Middleware
app.use(cors({ 
    origin: '*'
}));
app.use(helmet());
app.use(express.json());
app.use(cookieParser());
app.use("/trivias", limiter);

// Routes
app.use("/trivias", triviaRoutes);

// Root endpoint
app.get("/", (req, res) => {
    return res.status(200).json({
        message: "Hello World"
    });
});

module.exports = app;