const axios = require("axios");

const API_URL = "http://localhost:7676";

const attempt = {
  "AttemptName": "Leeeeeeon",
  "FinishDateTime": "2026-12-02 18:20:39.903",
  "questions": [
    {
      "ID": "7c750d5b-b31f-4bf2-89c1-18935d5ec6d8",
      "QuestionText": "What is 1+1?",
      "multipleAnswers": false,
      "options": [
        {
            "ID": "30d4269a-19b4-4c9c-b42a-776ba9a61d13",
            "text": "2",
            "selected": true
        },
        {
            "ID": "9e4622db-f571-4dc7-a43d-e9edd1e8e2dc",
            "text": "0",
            "selected": false
        }
    ]
    }
  ],
  "TriviaID": "7cab9e1a-5b2b-4392-aa42-c54d9ef5d093",
  "DateStarted": "2026-12-02 18:20:37.490"
};

const idempotencyKey = "30d4268a-19b4-4c9c-b42a-766ba9a61d21";

async function sendRequest(requestNumber) {
    try {
        const response = await axios.post(
            `${API_URL}/trivias/save/attempt`,
            attempt,
            {
                headers: {
                    "Idempotency-Key": idempotencyKey
                }
            }
        );

        console.log(`Request ${requestNumber}:`, response.status, response.data);
    } catch (error) {
        console.log(
            `Request ${requestNumber}:`,
            error.response?.status,
            error.response?.data
        );
    }
}

async function test() {
    await Promise.all([
        sendRequest(1),
        sendRequest(2)
    ]);
}

test();