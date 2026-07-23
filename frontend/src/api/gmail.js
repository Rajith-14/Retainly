const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8080/api";


// =========================================================
// HELPER — READ ERROR MESSAGE
// =========================================================

async function readErrorMessage(
  response,
  fallback
) {

  try {

    const data =
      await response.json();


    return (
      data?.message ||
      data?.error ||
      fallback
    );

  } catch {

    return fallback;
  }
}


// =========================================================
// GET GMAIL CONNECTION STATUS
// =========================================================

export async function getGmailStatus() {

  const response =
    await fetch(

      `${API_BASE_URL}/gmail/status`,

      {

        method: "GET",

        credentials: "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  if (response.status === 401) {

    throw new Error(

      "Your session has expired. Please sign in again."

    );
  }


  if (!response.ok) {

    const message =
      await readErrorMessage(

        response,

        "Unable to check Gmail connection."

      );


    throw new Error(
      message
    );
  }


  return await response.json();
}


// =========================================================
// START GMAIL CONNECTION
// =========================================================

export async function connectGmail() {

  const response =
    await fetch(

      `${API_BASE_URL}/gmail/connect`,

      {

        method: "GET",

        /*
         * IMPORTANT:
         *
         * Sends:
         *
         * retainly_token
         *
         * and allows backend to establish:
         *
         * JSESSIONID
         *
         * JSESSIONID stores temporary Gmail
         * OAuth state.
         */

        credentials: "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  if (response.status === 401) {

    throw new Error(

      "Your session has expired. Please sign in again."

    );
  }


  if (!response.ok) {

    const message =
      await readErrorMessage(

        response,

        "Unable to connect Gmail."

      );


    throw new Error(
      message
    );
  }


  const data =
    await response.json();


  return data;
}


// =========================================================
// CONNECT AND REDIRECT TO GOOGLE
// =========================================================

export async function startGmailConnection() {

  const data =
    await connectGmail();


  // Already connected

  if (data.connected === true) {

    return data;
  }


  if (!data.authorizationUrl) {

    throw new Error(

      "Google authorization URL was not returned by the server."

    );
  }


  /*
   * Full browser navigation is important.
   *
   * Do NOT use React Router navigate()
   * for an external Google URL.
   */

  window.location.assign(

    data.authorizationUrl

  );


  return data;
}


// =========================================================
// SCAN GMAIL
// =========================================================

export async function scanGmail() {

  const response =
    await fetch(

      `${API_BASE_URL}/gmail/scan`,

      {

        method: "POST",

        credentials: "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  if (response.status === 401) {

    throw new Error(

      "Your session has expired. Please sign in again."

    );
  }


  if (!response.ok) {

    const message =
      await readErrorMessage(

        response,

        "Unable to scan Gmail."

      );


    throw new Error(
      message
    );
  }


  return await response.json();
}


// =========================================================
// DISCONNECT GMAIL
// =========================================================

export async function disconnectGmail() {

  const response =
    await fetch(

      `${API_BASE_URL}/gmail/disconnect`,

      {

        method: "DELETE",

        credentials: "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  if (response.status === 401) {

    throw new Error(

      "Your session has expired. Please sign in again."

    );
  }


  if (!response.ok) {

    const message =
      await readErrorMessage(

        response,

        "Unable to disconnect Gmail."

      );


    throw new Error(
      message
    );
  }


  return await response.json();
}