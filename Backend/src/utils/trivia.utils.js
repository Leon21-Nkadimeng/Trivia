const triviaService = require("../services/trivia.service");

const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

const crypto = require("crypto");

async function generateRoomCode() {
  let code = '';
  while(true) {
    
    for(let i = 0; i < 7; i++) {
      const random = Math.floor(Math.random() * characters.length) + 1;
      code += characters.charAt(random);
    }

    const trivia = await triviaService.getTriviaByRoomCode(code);
    //console.log(trivia);
    if(trivia.length === 0)
      return code;
    
    code ='';
  }

  
}


function hashAttempt(attempt) {


    const answers = formatAttemptAnswersForDBInsertion(attempt.questions);
    const canonicalAttempt = {
        TriviaID: attempt.TriviaID,
        AttemptName: attempt.AttemptName,
        DateStarted: attempt.DateStarted,
        FinishDateTime: attempt.FinishDateTime,
        answers: [...answers].sort()
    };

    return crypto
        .createHash("sha256")
        .update(JSON.stringify(canonicalAttempt))
        .digest("hex");
}

function hashTrivia(trivia) {
  const canonicalTrivia = {
    AdminName: trivia.AdminName,
    triviaTitle: trivia.triviaTitle,
    Email: trivia.Email,

    questions: trivia.questions.map(question => ({
      text: question.text,
      options: question.options.map(option => ({
        text: option.text,
        isCorrect: option.isCorrect ? 1 : 0
      }))
    }))
  };

  return crypto
    .createHash("sha256")
    .update(JSON.stringify(canonicalTrivia))
    .digest("hex");
}

function formatAttemptAnswersForDBInsertion(questions) {

  const answers = [];

  questions.forEach(question => {
    question.options.forEach(option => {
      if(option.selected)
        answers.push(option.ID);
    })
  });

  return answers;
}


module.exports = { generateRoomCode, hashAttempt, formatAttemptAnswersForDBInsertion, hashTrivia };