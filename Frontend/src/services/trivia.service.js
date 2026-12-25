import API_BASE_URL from "../config/api";

export async function submitTrivia(trivia, idempotencyKey) {
  
    const API_URL = `${API_BASE_URL}/trivias/create`;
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
  const API_URL = `${API_BASE_URL}/trivias/get/trivia/${roomCode}`;
  const response = await fetch(API_URL);
  return response;
}


export async function submitAttempt(attempt, IdempotencyKey) {
  const API_URL = `${API_BASE_URL}/trivias/save/attempt`;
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
 
   const API_URL = `${API_BASE_URL}/trivias/manage/${adminToken}`;

   const response = await fetch(API_URL);

   return response;
}

export async function stopTrivia(adminToken) {
  console.log(adminToken)
  const API_URL = `${API_BASE_URL}/trivias/stop/${adminToken}`;
  const response = await fetch(API_URL);

   return response;
}


