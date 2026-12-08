const request = require("supertest");
const app = require("../src/app");

const triviaService = require("../src/services/trivia.service");
const utils = require("../src/utils/trivia.utils");

const { sendTriviaManagementLink } = require("../src/services/gmail.service");

const { getIO } = require("../src/socket");

const emit = jest.fn();

jest.mock("../src/services/trivia.service");
jest.mock("../src/utils/trivia.utils");
jest.mock("../src/services/gmail.service", () => ({
  sendTriviaManagementLink: jest.fn()
}));
jest.mock("../src/socket", () => ({
  getIO: jest.fn()
}));

getIO.mockReturnValue({
  to: jest.fn().mockReturnValue({
    emit
  })
});

const idempotencyKey = '6b17d0e5-a7dc-4e59-aff5-f9396a87449d';

describe("POST /trivias/create", () => {
  // sample trivia data
  const triviaData = {
    AdminName: "Leon",
    triviaTitle: "Computer Science Trivia",
    Email: "leon@example.com",
    questions: [
        {
            text: "What is OOP?",
            options: [
                { text: "Object Oriented Programming", isCorrect: true },
                { text: "Operating Operating Protocol", isCorrect: false }
            ]
        }
    ]
  };


  test("should successfully create a trivia", async () => {
    const roomCode = "ABC123";
    utils.generateRoomCode.mockResolvedValueOnce(roomCode);

    triviaService.addTrivia.mockResolvedValueOnce(undefined);

    sendTriviaManagementLink.mockResolvedValueOnce(undefined);

    

    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send(triviaData);

    console.log("Status", response.status);
    console.log("Body: ", response.body);

    expect(triviaService.addTrivia).toHaveBeenCalledWith({
      triviaID: expect.any(String),
      triviaTitle: "Computer Science Trivia",
      AdminName: "Leon",
      Email: "leon@example.com",
      AdminToken: expect.any(String),
      RoomCode: roomCode,
      questions: [
        {
          questionID: expect.any(String),
          text: "What is OOP?",
          options: [
            {
              optionID: expect.any(String),
              text: "Object Oriented Programming", 
              isCorrect: 1
            },
            {
              optionID: expect.any(String),
              text: "Operating Operating Protocol", 
              isCorrect: 0
            }
          ]
        }
      ],
      IdempotencyKey: "6b17d0e5-a7dc-4e59-aff5-f9396a87449d",
      payloadHash: undefined
    });

    expect(sendTriviaManagementLink).toHaveBeenCalledWith({
        to: "leon@example.com",
        adminToken: expect.any(String)
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
        message: "Trivia created successfully",
        RoomCode: "ABC123",
        AdminToken: expect.any(String)
    });

    expect(triviaService.addTrivia).toHaveBeenCalledTimes(1);
    expect(sendTriviaManagementLink).toHaveBeenCalledWith({
      to: "leon@example.com",
      adminToken: expect.any(String)
    })
    expect(sendTriviaManagementLink).toHaveBeenCalledTimes(1);
  });


  test("should return a status of 500 if there is a database error", async () => {
    triviaService.addTrivia.mockRejectedValueOnce(new Error("Database error")); 
    sendTriviaManagementLink.mockResolvedValueOnce(undefined);
    const roomCode = "ABC123";
    utils.generateRoomCode.mockResolvedValueOnce(roomCode);

    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send(triviaData);

    expect(triviaService.addTrivia).toHaveBeenCalledWith({
      triviaID: expect.any(String),
      triviaTitle: "Computer Science Trivia",
      AdminName: "Leon",
      Email: "leon@example.com",
      AdminToken: expect.any(String),
      RoomCode: roomCode,
      questions: [
        {
          questionID: expect.any(String),
          text: "What is OOP?",
          options: [
            {
              optionID: expect.any(String),
              text: "Object Oriented Programming", 
              isCorrect: 1
            },
            {
              optionID: expect.any(String),
              text: "Operating Operating Protocol", 
              isCorrect: 0
            }
          ]
        }
      ],
      IdempotencyKey: "6b17d0e5-a7dc-4e59-aff5-f9396a87449d",
      payloadHash: undefined
    });

    // expect an error status from the server
    expect(response.status).toBe(500);
    expect(response.body.message).toEqual("Database error");

    expect(triviaService.addTrivia).toHaveBeenCalledTimes(1);
    expect(sendTriviaManagementLink).not.toHaveBeenCalled();
    
  });

  test("should return status 400 if there is missing trivia data", async () => {
    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send({});

      expect(triviaService.addTrivia).not.toHaveBeenCalled();

      expect(response.status).toBe(400);
      expect(response.body).toEqual({message:"Missing information."});
  });

  test("should return status 400 if there is no trivia sent", async () => {
    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send(undefined);

      expect(triviaService.addTrivia).not.toHaveBeenCalled();

      expect(response.status).toBe(400);
      expect(response.body).toEqual({message:"Missing information."});
  });

  test("should return status 400 if an invalid email is sent", async () => {

    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leonexample.com",
        questions: [
            {
                text: "What is OOP?",
                options: [
                    { text: "Object Oriented Programming", isCorrect: true },
                    { text: "Operating Operating Protocol", isCorrect: false }
                ]
            }
        ]
      });

    // check the status and the response message
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Invalid email address format"
    });
  });

  test("should return a status 400 if at least one question is missing the question text", async () => {
    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leon@example.com",
        questions: [
          {
            options: [
              { text: "Object Oriented Programming", isCorrect: true },
              { text: "Operating Operating Protocol", isCorrect: false }
            ]
          }
        ]
      });

    // check the status and the response message
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Question 1 has no text"
    });

  });

  test("should return status 400 if at least one question has no options", async () => {
    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leon@example.com",
        questions: [
          {
            text: "What is OOP?"
          }
        ]
      });


      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "Question 1 is missing options"
      });

    
  });

  test("should return status 400 if at least one question has less than 2 options (you need two or more options)", async () => {
    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leon@example.com",
        questions: [
          {
            text: "What is OOP?",
            options: [
              { text: "Object Oriented Programming", isCorrect: true }
            ]
          }
        ]
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Question 1 must have at least 2 options"
    });
  });

  test("should return status 400 if at least one option has no text", async () => {

    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leon@example.com",
        questions: [
          {
            text: "What is OOP?",
            options: [
              { text: "Object Oriented Programming", isCorrect: true },
              { isCorrect: false }
            ]
          }
        ]
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Option 2 for question 1 does not have text"
    });

  });

  test("should return status 400 if a question has no correct options", async () => {

    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leon@example.com",
        questions: [
          {
            text: "What is OOP?",
            options: [
              { text: "Object Oriented Programming", isCorrect: false },
              { text: "Operating Operating Protocol", isCorrect: false }
            ]
          }
        ]
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "Question 1 has no correct answer or answers"
      });


  });

  test("should return status 400 if the idempotency key is invalid (not UUID 8)", async () => {
    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", "idempotencyKey")
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leon@example.com",
        questions: [
          {
            text: "What is OOP?",
            options: [
              { text: "Object Oriented Programming", isCorrect: false },
              { text: "Operating Operating Protocol", isCorrect: false }
            ]
          }
        ]
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Invalid Idempotency-Key format"
    });   
  });

  test("should return status 400 if the idempotency key is not provided in the reequest headers", async () => {
    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leon@example.com",
        questions: [
          {
            text: "What is OOP?",
            options: [
              { text: "Object Oriented Programming", isCorrect: false },
              { text: "Operating Operating Protocol", isCorrect: false }
            ]
          }
        ]
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Idempotency-Key header is required"
    });
  });

  test("should return status 201 if the idempotency record exists", async () => {
    jest.clearAllMocks();
    triviaService.getIdempotencyRecord.mockResolvedValueOnce({
        ID: "a1b2c3d4-e5f6-7890-abcd-123456789012",
        IdempotencyKey: idempotencyKey,
        PayloadHash: "a8f5f167f44f4964e6c998dee827110c",
        ResponseStatus: 201,
        ResponseBody: JSON.stringify({
            message: "Trivia attempt successfully submitted",
            attemptID: "7f3a9b21-4c62-4d18-9e12-123456789abc"
        }),
        CreatedAt: new Date("2026-12-08T09:00:00Z")
    });

    

    const response = await request(app)
      .post("/trivias/create")
      .set("Content-Type", "application/json")
      .set("Idempotency-Key", idempotencyKey)
      .send({
        AdminName: "Leon",
        triviaTitle: "Computer Science Trivia",
        Email: "leon@example.com",
        questions: [
          {
            text: "What is OOP?",
            options: [
              { text: "Object Oriented Programming", isCorrect: true },
              { text: "Operating Operating Protocol", isCorrect: false }
            ]
          }
        ]
      });
      expect(triviaService.addTrivia).not.toHaveBeenCalled();
console.log(response.body);
      expect(response.status).toBe(201);
      


  });

/*
  beforeEach(() => {
    triviaService.getIdempotencyRecord.mockResolvedValueOnce({
        ID: "a1b2c3d4-e5f6-7890-abcd-123456789012",
        IdempotencyKey: "6b17d0e5-a7dc-4e59-aff5-f9396a87449d",//"550e8400-e29b-41d4-a716-446655440000",
        PayloadHash: "a8f5f167f44f4964e6c998dee827110c",
        ResponseStatus: 201,
        ResponseBody: JSON.stringify({
            message: "Trivia attempt successfully submitted",
            attemptID: "7f3a9b21-4c62-4d18-9e12-123456789abc"
        }),
        CreatedAt: new Date("2026-12-08T09:00:00Z")
    });
  });
*/
  beforeEach(() => {
    triviaService.getIdempotencyRecord.mockResolvedValueOnce(undefined);
  });
  // clear mocks after each test
  afterEach(() => {
    jest.clearAllMocks();
  });
});
/*
const roomCode = "ABC123";

describe(`GET /trivias/get/trivia/${roomCode}`, () => {
  // clear all mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });
  const trivia = [
    {
      ID: ';aksldfjasdfas',
      TriviaTitle: 'Computer Science Trivia',
      AdminName: 'Leon',
      Email: "leon@mail.com",
      AdminToken: "abcdefghijklmnopq123",
      RoomCode: roomCode,
      DateCreated: '2026/11/20 10:00:12',
      DateStarted: '2026/11/20 10:00:12',
      DateClosed: null,
      Status: 'Open'
    }
  ];

  const questions = [
    {
      questionID: "question-123",
      text: "What is OOP?",
      options: [
        {
            optionID: "option-1",
            text: "Object Oriented Programming",
            isCorrect: 1
        },
        {
            optionID: "option-2",
            text: "Old Object Programming",
            isCorrect: 0
        }
      ]
    }
  ];

  test("should successfully retrieve a trivia with one question and one answer", async () => {
    triviaService.getTriviaAvailableByRoomCode.mockResolvedValueOnce(trivia);

    // mock the questions
    triviaService.getTriviaQuestions.mockResolvedValueOnce([
      {
        ID: "question-123",
        QuestionText: "What is OOP?"
      }
    ]);
    // mock the question's options
    triviaService.getQuestionOptions.mockResolvedValueOnce([
      {
        ID: "option-1",
        OptionText: "Object Oriented Programming",
        IsCorrect: 1
      },
      {
        ID: "option-2",
        OptionText: "Old Object Programming",
        IsCorrect: 0
      }
    ]);


    const response = await request(app)
      .get(`/trivias/get/trivia/ABC123`);

    expect(triviaService.getTriviaAvailableByRoomCode).toHaveBeenCalledTimes(1);
    expect(triviaService.getTriviaQuestions).toHaveBeenCalledTimes(1);

    expect(triviaService.getTriviaAvailableByRoomCode).toHaveBeenCalledWith("ABC123");
    expect(triviaService.getTriviaQuestions).toHaveBeenCalledWith(";aksldfjasdfas");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      ID: ";aksldfjasdfas",
      TriviaTitle: "Computer Science Trivia",
      AdminName: "Leon",
      questions: [
        {
          ID: "question-123",
          QuestionText: "What is OOP?",
          multipleAnswers: false,
          options: [
            {
              ID: "option-1",
              text: "Object Oriented Programming",
              selected: false
            },
            {
              ID: "option-2",
              text: "Old Object Programming",
              selected: false
            }
          ]
        }
      ]
    });
  });

  test("should successfully retrieve a trivia with more than one question and more than one answer", async () => {
    triviaService.getTriviaAvailableByRoomCode.mockResolvedValueOnce(trivia);

    // mock the questions
    triviaService.getTriviaQuestions.mockResolvedValueOnce([
      {
        ID: "question-123",
        QuestionText: "What is OOP?"
      },
      {
        ID: "question-456",
        QuestionText: "Select all statically typed languages below."
      }
    ]);
    // mock the question's options
    triviaService.getQuestionOptions.mockResolvedValueOnce([
      {
        ID: "option-1",
        OptionText: "Object Oriented Programming",
        IsCorrect: 1
      },
      {
        ID: "option-2",
        OptionText: "Old Object Programming",
        IsCorrect: 0
      }
    ])
    .mockResolvedValueOnce([
      {
        ID: "option-2",
        OptionText: "C++",
        IsCorrect: 1
      },
      {
        ID: "option-3",
        OptionText: "Python",
        IsCorrect: 0
      },
      {
        ID: "option-4",
        OptionText: "Java",
        IsCorrect: 1
      },
      {
        ID: "option-5",
        OptionText: "JavaScript",
        IsCorrect: 0
      }
    ]);


    const response = await request(app)
      .get(`/trivias/get/trivia/ABC123`);

    expect(triviaService.getTriviaAvailableByRoomCode).toHaveBeenCalledTimes(1);


    expect(triviaService.getTriviaQuestions).toHaveBeenCalledTimes(1);

    expect(triviaService.getQuestionOptions).toHaveBeenCalledTimes(2);

    expect(triviaService.getTriviaAvailableByRoomCode).toHaveBeenCalledWith("ABC123");
    expect(triviaService.getTriviaQuestions).toHaveBeenCalledWith(";aksldfjasdfas");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      ID: ";aksldfjasdfas",
      TriviaTitle: "Computer Science Trivia",
      AdminName: "Leon",
      questions: [
        {
          ID: "question-123",
          QuestionText: "What is OOP?",
          multipleAnswers: false,
          options: [
            {
              ID: "option-1",
              text: "Object Oriented Programming",
              selected: false
            },
            {
              ID: "option-2",
              text: "Old Object Programming",
              selected: false
            }
          ]
        },
        {
          ID: "question-456",
          QuestionText: "Select all statically typed languages below.",
          multipleAnswers: true,
          options: [
            {
              ID: "option-2",
              text: "C++",
              selected: false
            },
            {
              ID: "option-3",
              text: "Python",
              selected: false
            },
            {
              ID: "option-4",
              text: "Java",
              selected: false
            },
            {
              ID: "option-5",
              text: "JavaScript",
              selected: false
            }
          ]
        }
      ]
    });
  });

  test("should return a 404 if a trivia is not found", async () => {
    triviaService.getTriviaAvailableByRoomCode.mockResolvedValueOnce([]);

    // make the request
    const response = await request(app)
      .get(`/trivias/get/trivia/ABC456`);

    // should attempt to get a trivia with the right room code
    expect(triviaService.getTriviaAvailableByRoomCode).toHaveBeenCalledTimes(1);
    expect(triviaService.getTriviaAvailableByRoomCode).toHaveBeenCalledWith("ABC456");

    // should not attempt to get the questions since there is no trivia
    expect(triviaService.getTriviaQuestions).not.toHaveBeenCalled();
    // should not attempt to get the questions options since there is no trivia
    expect(triviaService.getQuestionOptions).not.toHaveBeenCalled();
   

    expect(response.status).toBe(404);

    expect(response.body).toEqual({
      message: "Trivia not found"
    });
  });

  test("should return a 500 if there is an exception on the backend", async () => {
    triviaService.getTriviaAvailableByRoomCode.mockRejectedValueOnce(new Error("Database error"));

    // make the request
    const response = await request(app)
      .get(`/trivias/get/trivia/ABC456`);

    // should attempt to get a trivia with the right room code
    expect(triviaService.getTriviaAvailableByRoomCode).toHaveBeenCalledTimes(1);
    expect(triviaService.getTriviaAvailableByRoomCode).toHaveBeenCalledWith("ABC456");

    // should not attempt to get the questions since there is a failed attempt to get the trivia
    expect(triviaService.getTriviaQuestions).not.toHaveBeenCalled();
    // should not attempt to get the questions options since there is a failed attempt to get the trivia
    expect(triviaService.getQuestionOptions).not.toHaveBeenCalled();
   

    expect(response.status).toBe(500);

    expect(response.body).toEqual({
      message: "Database error"
    });
  });
});


describe("POST /trivias/save/attempt", () => {
   // clear all mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });
  const attempt = {
    TriviaID: "trivia-123",
    AttemptName: "Leon",
    DateStarted: "2026/11/12 00:30",
    FinishDateTime: "2026/11/12 00:31",
    questions: [
        {
            ID: "question-1",
            options: [
                {
                    ID: "option-1",
                    selected: true
                },
                {
                    ID: "option-2",
                    selected: false
                }
            ]
        }
    ]
};

  const trivia = {
    ID: "trivia-123",
    TriviaTitle: "Computer Science Trivia",
    AdminName: "Leon",
    Email: "leon@mail.com",
    AdminToken: "admin-token-123",
    RoomCode: "ABC123",
    DateCreated: "2026/11/12 00:35",
    DateStarted: "2026/11/12 00:35",
    DateClosed: null,
    Status: "Open"
  };

  test("should successfully submit a trivia attempt", async () => {
    triviaService.getTriviaByTriviaID.mockResolvedValueOnce([trivia]);
    triviaService.getLeaderboard.mockResolvedValueOnce([]);
    triviaService.getAdminToken.mockResolvedValueOnce("admin-token-123");
    const response = await request(app)
      .post("/trivias/save/attempt")
      .send(attempt);

    

    expect(triviaService.addAttempt).toHaveBeenCalledWith({
      TriviaID: "trivia-123",
      AttemptName: "Leon",
      answers: ["option-1"],
      DateStarted: "2026/11/12 00:30",
      FinishDateTime: "2026/11/12 00:31",
      ID: expect.any(String)
    });
    expect(triviaService.addAttempt).toHaveBeenCalledTimes(1);

    expect(triviaService.getLeaderboard).toHaveBeenCalledTimes(1);

    expect(emit).toHaveBeenCalledWith(
      "leaderboard:update",
      []
    );

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      message: "Trivia attempt added successfully"
    });
  });

  test("should return 400 if required trivia information is missing", async () => {
    const invalidAttempt = {
        ...attempt,
        AttemptName: undefined
    };

    const response = await request(app)
        .post("/trivias/save/attempt")
        .send(invalidAttempt);

    expect(response.status).toBe(400);

    expect(response.body).toEqual({
        message: "Missing trivia information."
    });

    expect(triviaService.addAttempt).not.toHaveBeenCalled();
  });

  test("should return 400 if the trivia is not found", async () => {
    triviaService.getTriviaByTriviaID.mockResolvedValueOnce([]);

    const response = await request(app)
      .post("/trivias/save/attempt")
      .send(attempt);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      message:"Trivia not found"
    })
  });

  test("should return 400 if the trivia is closed", async () => {
    triviaService.getTriviaByTriviaID.mockResolvedValueOnce([{
      ID: "trivia-123",
      TriviaTitle: "Computer Science Trivia",
      AdminName: "Leon",
      Email: "leon@mail.com",
      AdminToken: "admin-token-123",
      RoomCode: "ABC123",
      DateCreated: "2026/11/12 00:35",
      DateStarted: "2026/11/12 00:35",
      DateClosed: null,
      Status: "Closed"
    }]);

    const response = await request(app)
      .post("/trivias/save/attempt")
      .send(attempt);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message:"Cannot participate in trivia. Trivia is closed."
    });
  });

  test("should return 400 if there are no options for at least one question in the sent attempt", async () => {
    triviaService.getTriviaByTriviaID.mockResolvedValueOnce([trivia]);
    const response = await request(app)
      .post("/trivias/save/attempt")
      .send({
        TriviaID: "trivia-123",
        AttemptName: "Leon",
        DateStarted: "2026/11/12 00:30",
        FinishDateTime: "2026/11/12 00:31",
        questions: [
            {
                ID: "question-1",
                options: []
            }
        ]
      });

    


    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message:"Invalid questions format"
    });
  });

  test("should return 400 if there are no selected options in the sent attempt", async () => {
    triviaService.getTriviaByTriviaID.mockResolvedValueOnce([trivia]);
    const response = await request(app)
      .post("/trivias/save/attempt")
      .send({
        TriviaID: "trivia-123",
        AttemptName: "Leon",
        DateStarted: "2026/11/12 00:30",
        FinishDateTime: "2026/11/12 00:31",
        questions: [
            {
                ID: "question-1",
                options: [
                    {
                        ID: "option-1",
                        selected: false
                    },
                    {
                        ID: "option-2",
                        selected: false
                    }
                ]
            }
        ]
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message:`No selected option is found on question 1`
    });
  });


  test("should return status 500 if there is an exception", async () => {
    triviaService.getTriviaByTriviaID.mockRejectedValueOnce(new Error("Database error"));
    const response = await request(app)
      .post("/trivias/save/attempt")
      .send(attempt);

    expect(triviaService.addAttempt).not.toHaveBeenCalled();
    expect(triviaService.getAdminToken).not.toHaveBeenCalled();
    expect(triviaService.getLeaderboard).not.toHaveBeenCalled();


    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      message:"Database error"
    })
  });

});


describe("GET /trivias/manage/admin-token-123", () => {
  // clear all mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });
  const triviaManagementDetails = {
    triviaID: "trivia-123",
    TriviaTitle: "Computer Science Trivia",
    AdminName: "Leon",
    Email: "leon@mail.com",
    AdminToken: "admin-token-123",
    RoomCode: "ABC123",
    Status: "Open",
    questions: 1,
    participants: 2
  };

  const leaderboard = [
    {
      attempt_time_minutes: 0.5,
      AttemptName: "Leon",
      correct_answers: 1
    },
    {
      attempt_time_minutes: 0.2,
      AttemptName: "John",
      correct_answers: 0
    }
  ];



  test("should successfully retrieve a trivia using the admin token", async () => {

    triviaService.getTriviaDetailsForManagement.mockResolvedValueOnce([triviaManagementDetails]);
    triviaService.getLeaderboard.mockResolvedValueOnce(leaderboard);

    const response = await request(app)
      .get("/trivias/manage/admin-token-123");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      trivia: {
        triviaID: "trivia-123",
        TriviaTitle: "Computer Science Trivia",
        AdminName: "Leon",
        Email: "leon@mail.com",
        AdminToken: "admin-token-123",
        RoomCode: "ABC123",
        Status: "Open",
        questions: 1,
        participants: 2
      }, 
      leaderboard: [
        {
          attempt_time_minutes: 0.5,
          AttemptName: "Leon",
          correct_answers: 1
        },
        {
          attempt_time_minutes: 0.2,
          AttemptName: "John",
          correct_answers: 0
        }
      ]
    });


  });

  test("should return 404 if a trivia does not exist", async () => {
    triviaService.getTriviaDetailsForManagement.mockResolvedValueOnce([]);

    const response = await request(app)
      .get("/trivias/manage/admin-token-123");


    expect(triviaService.getLeaderboard).not.toHaveBeenCalled();


    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      message: "Trivia not found"
    });

  });
  test("should return a 404 if the admin token is not provided", async () => {
    const response = await request(app)
      .get("/trivias/manage/");
    
    expect(response.status).toBe(404);

  });

});

describe("POST /trivias/stop/admin-token-123", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  test("should successfully stop a trivia", async () => {
    const response = await request(app)
      .get("/trivias/stop/admin-token-123");
    expect(triviaService.stopTrivia).toHaveBeenCalledWith("admin-token-123");
    expect(triviaService.stopTrivia).toHaveBeenCalledTimes(1);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: "Success"
    });
  });

  test("should return 500 if there is an exception", async () => {
    triviaService.stopTrivia.mockRejectedValueOnce(new Error("Database error"));

    const response = await request(app)
      .get("/trivias/stop/admin-token-123");
    expect(triviaService.stopTrivia).toHaveBeenCalledWith("admin-token-123");
    expect(triviaService.stopTrivia).toHaveBeenCalledTimes(1);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      message: "Database error"
    });
  });

  test("should return 404 if the admin token is missing", async () => {
    const response = await request(app)
        .get("/trivias/stop/");

    expect(response.status).toBe(404);
    expect(triviaService.stopTrivia).not.toHaveBeenCalled();
  });
});*/