// =========================================================
// API BASE URL
// =========================================================
//
// Development:
// http://localhost:8080/api
//
// Production:
// Set:
//
// VITE_API_BASE_URL=https://your-api-domain.com/api
//
// in your frontend environment configuration.
//
// =========================================================

export const API_BASE_URL =

  import.meta.env.VITE_API_BASE_URL ||

  "http://localhost:8080/api";


// =========================================================
// COMMON API REQUEST FUNCTION
// =========================================================
//
// Example:
//
// request("/auth/login", {
//
//   method: "POST",
//
//   body: {
//
//     email,
//     password
//
//   }
//
// });
//
//
// Authentication:
//
// credentials: "include"
//
// automatically allows the browser to send:
//
// retainly_token
//
// HttpOnly JWT cookie.
//
// =========================================================

export async function request(

  path,

  options = {}

) {

  // -------------------------------------------------------
  // READ OPTIONS
  // -------------------------------------------------------

  const {

    method = "GET",

    body,

    headers = {},

    signal

  } = options;


  // -------------------------------------------------------
  // BUILD HEADERS
  // -------------------------------------------------------

  const requestHeaders = {

    Accept:
      "application/json",

    ...headers

  };


  // -------------------------------------------------------
  // BUILD FETCH CONFIGURATION
  // -------------------------------------------------------

  const fetchOptions = {

    method,

    credentials:
      "include",

    headers:
      requestHeaders,

    signal

  };


  // -------------------------------------------------------
  // ADD REQUEST BODY
  // -------------------------------------------------------
  //
  // Only set Content-Type when we actually
  // have a request body.
  //
  // This prevents unnecessary CORS preflight
  // requests for simple GET requests.
  //
  // -------------------------------------------------------

  if (body !== undefined) {

    /*
     * If FormData is passed, DO NOT manually
     * set Content-Type.
     *
     * Browser automatically creates:
     *
     * multipart/form-data; boundary=...
     */

    if (body instanceof FormData) {

      fetchOptions.body =
        body;

    } else {

      requestHeaders[
        "Content-Type"
      ] =
        "application/json";


      fetchOptions.body =

        typeof body === "string"

          ? body

          : JSON.stringify(
              body
            );

    }

  }


  let response;


  // =========================================================
  // SEND REQUEST
  // =========================================================

  try {

    response =

      await fetch(

        `${API_BASE_URL}${path}`,

        fetchOptions

      );

  } catch (networkError) {


    /*
     * AbortController cancellation
     */

    if (

      networkError?.name ===
      "AbortError"

    ) {

      throw networkError;

    }


    /*
     * Backend unavailable,
     * CORS failure,
     * network disconnected, etc.
     */

    const error =
      new Error(

        "Unable to connect to the server. Please try again."

      );


    error.status =
      0;


    error.cause =
      networkError;


    throw error;

  }


  // =========================================================
  // HANDLE RESPONSE BODY
  // =========================================================

  let data = null;


  const contentType =

    response.headers.get(

      "content-type"

    ) || "";


  /*
   * 204 = No Content
   *
   * Do not try response.json()
   * because there is no body.
   */

  if (

    response.status !== 204

  ) {

    try {

      if (

        contentType.includes(

          "application/json"

        )

      ) {

        data =

          await response.json();

      } else {

        const text =

          await response.text();


        data =

          text || null;

      }

    } catch {

      /*
       * Invalid / empty response body.
       */

      data = null;

    }

  }


  // =========================================================
  // HANDLE HTTP ERRORS
  // =========================================================

  if (!response.ok) {


    let message =

      "Request failed";


    /*
     * Backend returned:
     *
     * {
     *   "message": "..."
     * }
     */

    if (

      data &&

      typeof data === "object"

    ) {

      message =

        data.message ||

        data.error ||

        message;

    }


    /*
     * Backend returned plain text.
     */

    else if (

      typeof data === "string" &&

      data.trim()

    ) {

      message =
        data.trim();

    }


    const error =
      new Error(
        message
      );


    // HTTP status:
    // 400, 401, 403, 404, 500...

    error.status =
      response.status;


    // Complete backend response

    error.data =
      data;


    // Original fetch response

    error.response =
      response;


    throw error;

  }


  // =========================================================
  // SUCCESS
  // =========================================================

  return data;
}