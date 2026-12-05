const db = require("../config/database");

/**
 * Adds a trivia to the MySQL database using a connectinoo from the database connection pool.
 * @param trivia The trivia we want to add to the database.
 */
async function addTrivia(trivia) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query(
      "INSERT INTO Idempotency_Key (IdempotencyKey, RequestHash, ExpiresAt) VALUES (?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 24 HOUR));",
      [trivia.IdempotencyKey, trivia.payloadHash]
    );

    const triviaSQL = 'INSERT INTO Trivia (ID, TriviaTitle, AdminName, Email, AdminToken, RoomCode, Status) VALUES (?, ?, ?, ?, ?, ?, "Open")';

    // add a trivia
    await connection.query(triviaSQL, [trivia.triviaID, trivia.triviaTitle, trivia.AdminName, trivia.Email, trivia.AdminToken, trivia.RoomCode]);

    // add the questions
    const questionSQL = 'INSERT INTO Question (ID, TriviaID, QuestionText) VALUES (?,?,?)';
    const optionSQL = 'INSERT INTO Question_Option (ID, QuestionID, OptionText, IsCorrect) VALUES (?, ?, ?, ?)';
    for(let i = 0; i < trivia.questions.length; i++) {
      // add the question
      const question = trivia.questions[i];
      await connection.query(questionSQL, [question.questionID, trivia.triviaID, question.text]);
    
      for(let j = 0; j < trivia.questions[i].options.length; j++) {
        const option = trivia.questions[i].options[j];
        await connection.query(optionSQL, [option.optionID, question.questionID, option.text, option.isCorrect]);
      }
    }

    // insert the idempotency information
    const ResponseBody = JSON.stringify({
      message:`Trivia created successfully`, 
      RoomCode: trivia.RoomCode, 
      AdminToken: trivia.AdminToken
    });

    await connection.query("UPDATE Idempotency_Key SET ResponseStatus = ?, ResponseBody = ? WHERE IdempotencyKey = ?;", [201, ResponseBody, trivia.IdempotencyKey]);

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

}

/**
 * gets a trivia using its room code enabling the customers to access a trivia by providing a room code.
 * @param roomCode the room code of the trivia we want to retrieve.
 * @returns a trivia and its questions
 */
async function getTriviaByRoomCode(roomCode) {
  const [trivia] = await db.query('SELECT * FROM Trivia WHERE RoomCode = ?', [roomCode]);
  return trivia;
}

/**
 * gets a trivia (opened or closed) using an admin code.
 * @param adminToken the admin token of the trivia we want to retrieve.
 * @returns a trivia and its questions
 */
async function getTriviaByAdminToken(adminToken) {
  const [trivia] = await db.query('SELECT * FROM Trivia WHERE AdminToken = ?', [adminToken]);
  return trivia;
}

/**
 * gets an available trivia using an room code.
 * @param roomCode the room code of the trivia we want to retrieve.
 * @returns a trivia and its questions
 */
async function getTriviaAvailableByRoomCode(roomCode) {
  const [trivia] = await db.query('SELECT * FROM Trivia WHERE RoomCode = ? AND Status ="Open"', [roomCode]);
  return trivia;
}

async function getTriviaQuestions(triviaID) {
  const questionsQuery = `SELECT ID, QuestionText FROM Question where TriviaID = ?`;

  const [questions] = await db.query(questionsQuery, [triviaID]);
  return questions;
}


async function getQuestionOptions(questionID) {

  const optionsQuery = `SELECT ID, OptionText, IsCorrect FROM Question_Option WHERE QuestionID = ?`;

  const [options] = await db.query(optionsQuery, [questionID]);
  return options;
}

async function addAttempt(attempt) {
  // get a connection from the pool
  const connection = await db.getConnection();

  try {
    // begin transaction
    await connection.beginTransaction();


    await connection.query(
      "INSERT INTO Idempotency_Key (IdempotencyKey, RequestHash, ExpiresAt) VALUES (?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 24 HOUR));",
      [attempt.IdempotencyKey, attempt.payloadHash]
    );

    const attemptSQL = 'INSERT INTO Trivia_Attempt (ID, TriviaID, AttemptName, DateStarted, DateSubmitted) VALUES (?, ?, ?, ?, ?)';
    await connection.query(attemptSQL, [attempt.ID, attempt.TriviaID, attempt.AttemptName, attempt.DateStarted, attempt.FinishDateTime]);

    const selectedOptionSQL = 'INSERT INTO Selected_Option (AttemptID, OptionID) VALUES (?, ?)';
    const answers = attempt.answers;
    for(let i = 0; i < answers.length; i++) {
      await connection.query(selectedOptionSQL, [attempt.ID, answers[i]]);
    }

    // insert the idempotency information
    const ResponseBody = JSON.stringify({
      message: "Trivia attempt added successfully"
    });

    await connection.query("UPDATE Idempotency_Key SET ResponseStatus = ?, ResponseBody = ? WHERE IdempotencyKey = ?;", [201, ResponseBody, attempt.IdempotencyKey]);
    

    // commit changes to the database
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getTriviaByTriviaID(triviaID) {
  const [trivia] = await db.query('SELECT * FROM Trivia WHERE ID = ?', [triviaID]);
  return trivia;
}

async function startTrivia(adminToken) {
  await db.query('UPDATE Trivia SET Status = "Open", DateStarted = NOW() WHERE AdminToken = ?', [adminToken]);
}

async function stopTrivia(adminToken) {
  await db.query('UPDATE Trivia SET Status = "Closed", DateClosed = NOW() WHERE AdminToken = ?', [adminToken]);
}


async function getTriviaDetailsForManagement(adminToken) {
  const SQL = `
    SELECT Trivia.ID as triviaID, Trivia.TriviaTitle, Trivia.Status, Trivia.AdminName, Trivia.RoomCode, COUNT(DISTINCT Question.ID) as questions, COUNT(DISTINCT Trivia_Attempt.ID) as participants
    FROM Trivia LEFT JOIN Question ON Question.TriviaID = Trivia.ID
    LEFT JOIN Trivia_Attempt on Trivia.ID = Trivia_Attempt.TriviaID
    WHERE Trivia.AdminToken = ?
    GROUP BY
        Trivia.ID,
        Trivia.TriviaTitle,
        Trivia.AdminName,
        Trivia.RoomCode
  `
  const [data] = await db.query(SQL, [adminToken]);
  return data;
}

async function getLeaderboard(adminToken) {
  /*const SQL = `
  SELECT
	TIMESTAMPDIFF(MICROSECOND, Trivia_Attempt.DateStarted, Trivia_Attempt.DateSubmitted) as attempt_time_minutes, 
    Trivia_Attempt.AttemptName, sum(u.IsCorrect) as correct_answers
  FROM Trivia_Attempt 
  inner join Trivia on Trivia.ID = Trivia_Attempt.TriviaID
  inner join Selected_Option on Selected_Option.AttemptID = Trivia_Attempt.ID
  inner join (select ID, IsCorrect from Question_Option) as u on u.ID = Selected_Option.OptionID
  WHERE Trivia.AdminToken = ?
  GROUP BY
      Trivia_Attempt.ID,
      Trivia_Attempt.AttemptName,
      Trivia_Attempt.DateStarted,
      Trivia_Attempt.DateSubmitted
  ORDER BY correct_answers DESC, attempt_time_minutes ASC
  `;*/

  const SQL = `
    SELECT
      TIMESTAMPDIFF(
          MICROSECOND,
          ta.DateStarted,
          ta.DateSubmitted
      ) AS attempt_time_minutes,
      ta.AttemptName,
      SUM(question_results.is_correct) AS correct_answers

    FROM Trivia_Attempt ta

    INNER JOIN Trivia t
        ON t.ID = ta.TriviaID

    INNER JOIN (
        SELECT
            so.AttemptID,
            qo.QuestionID,

            CASE
                WHEN SUM(qo.IsCorrect) = COUNT(*)
                THEN 1
                ELSE 0
            END AS is_correct

        FROM Selected_Option so

        INNER JOIN Question_Option qo
            ON qo.ID = so.OptionID

        GROUP BY
            so.AttemptID,
            qo.QuestionID
    ) AS question_results
        ON question_results.AttemptID = ta.ID

    WHERE t.AdminToken = ?

    GROUP BY
        ta.ID,
        ta.AttemptName,
        ta.DateStarted,
        ta.DateSubmitted

    ORDER BY
        correct_answers DESC,
        attempt_time_minutes ASC;
  `;

  const [data] = await db.query(SQL, [adminToken]);
  return data;
}

async function getAdminToken(triviaId) {
  const [rows] = await db.query(
    'SELECT AdminToken FROM Trivia WHERE ID = ?',
    [triviaId]
  );

  return rows[0]?.AdminToken;
}

async function getTriviaStatus(triviaID) {
  const [rows] = await db.query("SELECT Status FROM Trivia WHERE ID = ?", [triviaID]);
  return rows[0]?.Status;
}

async function getIdempotencyRecord(IdempotencyKey) {
  const [rows] = await db.query("SELECT * FROM Idempotency_Key WHERE IdempotencyKey = ?", [IdempotencyKey]);
  return rows[0];
}

module.exports= {addTrivia, getTriviaQuestions, getTriviaByRoomCode, getQuestionOptions, getTriviaAvailableByRoomCode, addAttempt, getTriviaByTriviaID, getTriviaByAdminToken, startTrivia, stopTrivia, getLeaderboard, getTriviaDetailsForManagement, getAdminToken, getTriviaStatus, getIdempotencyRecord};