export async function submitTrivia(trivia, idempotencyKey) {
  
    const API_URL = 'http://localhost:7676/trivias/create';
    //console.log(trivia);
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-type": "application/json",
        "Idempotency-Key": idempotencyKey
      },
      body: JSON.stringify(trivia)
    });

    const data = await response.json();

    return data;
}


export async function getTrivia(roomCode) {
  const API_URL = `http://localhost:7676/trivias/get/trivia/${roomCode}`;
  const response = await fetch(API_URL);
  return response;
}


export async function submitAttempt(attempt, IdempotencyKey) {
  const API_URL = `http://localhost:7676/trivias/save/attempt`;
  const response = await fetch(API_URL, {
    method:"POST",
    headers: {
      "Content-type":"application/json",
      "Idempotency-Key": IdempotencyKey
    },
    body: JSON.stringify(attempt)
  });

  return response;
}

export async function getTriviaForManagement(adminToken) {
 
   const API_URL = `http://localhost:7676/trivias/manage/${adminToken}`;

   const response = await fetch(API_URL);

   return response;
}

export async function stopTrivia(adminToken) {
  console.log(adminToken)
  const API_URL = `http://localhost:7676/trivias/stop/${adminToken}`;
  const response = await fetch(API_URL);

   return response;
}


