import {
  request,
  API_BASE_URL
} from "./client";


// =========================================================
// NORMAL LOGIN
//
// POST /api/auth/login
// =========================================================

export function login(
  email,
  password
) {

  return request(

    "/auth/login",

    {

      method:
        "POST",

      body: {

        email,

        password

      }

    }

  );
}


// =========================================================
// NORMAL SIGNUP
//
// POST /api/auth/signup
// =========================================================

export function signup(
  name,
  email,
  password
) {

  return request(

    "/auth/signup",

    {

      method:
        "POST",

      body: {

        name,

        email,

        password

      }

    }

  );
}


// =========================================================
// GET CURRENT AUTHENTICATED USER
//
// GET /api/auth/me
//
// retainly_token HttpOnly cookie is automatically
// sent by client.js using credentials: "include".
// =========================================================

export function getCurrentUser() {

  return request(

    "/auth/me"

  );
}


// =========================================================
// LOGOUT
//
// POST /api/auth/logout
//
// Backend clears retainly_token cookie.
// =========================================================

export function logout() {

  return request(

    "/auth/logout",

    {

      method:
        "POST"

    }

  );
}


// =========================================================
// FORGOT PASSWORD
//
// POST /api/auth/forgot-password
//
// Used by:
// ForgotPassword.jsx
// =========================================================

export async function forgotPassword(
  email
) {

  console.log(
    "FORGOT PASSWORD EMAIL:",
    email
  );

  console.log(
    "CALLING:",
    `${API_BASE_URL}/auth/forgot-password`
  );


  const result =
    await request(

      "/auth/forgot-password",

      {

        method: "POST",

        body: {
          email
        }

      }

    );


  console.log(
    "FORGOT PASSWORD RESPONSE:",
    result
  );


  return result;
}


// =========================================================
// RESET PASSWORD
//
// POST /api/auth/reset-password
//
// Used by:
// ResetPassword.jsx
// =========================================================

export function resetPassword(

  token,

  password

) {

  return request(

    "/auth/reset-password",

    {

      method:
        "POST",

      body: {

        token,

        password

      }

    }

  );
}


// =========================================================
// CHANGE PASSWORD
//
// Logged-in user changes password.
//
// POST /api/auth/change-password
//
// NOTE:
// Keep this only if your backend already has this endpoint.
// =========================================================

export function changePassword(

  currentPassword,

  newPassword

) {

  return request(

    "/auth/change-password",

    {

      method:
        "POST",

      body: {

        currentPassword,

        newPassword

      }

    }

  );
}


// =========================================================
// DELETE CURRENT ACCOUNT
//
// DELETE /api/auth/account
//
// NOTE:
// Keep this only if your backend already has this endpoint.
// =========================================================

export function deleteAccount() {

  return request(

    "/auth/account",

    {

      method:
        "DELETE"

    }

  );
}


// =========================================================
// GOOGLE LOGIN
//
// Browser redirects to Spring Boot.
// =========================================================

export function googleLoginUrl() {

  return (

    `${API_BASE_URL}`

    +

    "/oauth2/google/login"

  );
}


// =========================================================
// GOOGLE SIGNUP
//
// Browser redirects to Spring Boot.
// =========================================================

export function googleSignupUrl() {

  return (

    `${API_BASE_URL}`

    +

    "/oauth2/google/signup"

  );
}