const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8080/api";


// =====================================================
// COMMON RESPONSE PARSER
// =====================================================

async function parseResponse(response) {

  let data = null;

  const contentType =
    response.headers.get("content-type") || "";

  try {

    if (
      contentType.includes("application/json")
    ) {

      data =
        await response.json();

    } else {

      data =
        await response.text();

    }

  } catch {

    data = null;

  }


  if (!response.ok) {

    const message =

      typeof data === "object" &&
      data !== null

        ? data.message ||
          data.error ||
          `Request failed (${response.status})`

        : data ||
          `Request failed (${response.status})`;


    const error =
      new Error(message);


    error.status =
      response.status;

    error.data =
      data;


    throw error;

  }


  return data;

}


// =====================================================
// GET ALL SUBSCRIPTIONS
//
// GET /api/subscriptions
// =====================================================

export async function getSubscriptions() {

  const response =
    await fetch(

      `${API_BASE}/subscriptions`,

      {

        method:
          "GET",

        credentials:
          "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  return parseResponse(
    response
  );

}


// =====================================================
// GET SINGLE SUBSCRIPTION
//
// GET /api/subscriptions/{id}
// =====================================================

export async function getSubscription(id) {

  if (
    id === null ||
    id === undefined ||
    id === ""
  ) {

    throw new Error(
      "Subscription id is required."
    );

  }


  const response =
    await fetch(

      `${API_BASE}/subscriptions/${id}`,

      {

        method:
          "GET",

        credentials:
          "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  return parseResponse(
    response
  );

}


// =====================================================
// UPDATE SUBSCRIPTION STATUS
//
// PATCH /api/subscriptions/{id}/status
//
// ACTIVE
// UNUSED
// CANCELED
// =====================================================

export async function updateSubscriptionStatus(

  id,

  status

) {

  if (
    id === null ||
    id === undefined ||
    id === ""
  ) {

    throw new Error(
      "Subscription id is required."
    );

  }


  let normalizedStatus =

    String(status || "")

      .trim()

      .toUpperCase();


  if (
    normalizedStatus === "CANCELLED"
  ) {

    normalizedStatus =
      "CANCELED";

  }


  if (
    normalizedStatus === "INACTIVE"
  ) {

    normalizedStatus =
      "UNUSED";

  }


  const allowedStatuses = [

    "ACTIVE",

    "UNUSED",

    "CANCELED"

  ];


  if (
    !allowedStatuses.includes(
      normalizedStatus
    )
  ) {

    throw new Error(

      "Status must be ACTIVE, UNUSED, or CANCELED."

    );

  }


  const response =
    await fetch(

      `${API_BASE}/subscriptions/${id}/status`,

      {

        method:
          "PATCH",

        credentials:
          "include",

        headers: {

          Accept:
            "application/json",

          "Content-Type":
            "application/json"

        },

        body:
          JSON.stringify({

            status:
              normalizedStatus

          })

      }

    );


  return parseResponse(
    response
  );

}


// =====================================================
// UPDATE SUBSCRIPTION AMOUNT
//
// PUT /api/subscriptions/{id}/amount
// =====================================================

export async function updateSubscriptionAmount(

  id,

  amount

) {

  if (
    id === null ||
    id === undefined ||
    id === ""
  ) {

    throw new Error(
      "Subscription id is required."
    );

  }


  const numericAmount =
    Number(amount);


  if (

    !Number.isFinite(
      numericAmount
    )

    ||

    numericAmount <= 0

  ) {

    throw new Error(

      "Amount must be a positive number."

    );

  }


  const response =
    await fetch(

      `${API_BASE}/subscriptions/${id}/amount`,

      {

        method:
          "PUT",

        credentials:
          "include",

        headers: {

          Accept:
            "application/json",

          "Content-Type":
            "application/json"

        },

        body:
          JSON.stringify({

            amount:
              numericAmount

          })

      }

    );


  return parseResponse(
    response
  );

}


// =====================================================
// GET PRICE HIKES
//
// GET /api/subscriptions/price-hikes
// =====================================================

export async function getPriceHikes() {

  const response =
    await fetch(

      `${API_BASE}/subscriptions/price-hikes`,

      {

        method:
          "GET",

        credentials:
          "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  return parseResponse(
    response
  );

}


// =====================================================
// DISMISS PRICE HIKE
//
// POST /api/subscriptions/{id}/price-hikes/dismiss
// =====================================================

export async function dismissPriceHike(id) {

  if (
    id === null ||
    id === undefined ||
    id === ""
  ) {

    throw new Error(
      "Subscription id is required."
    );

  }


  const response =
    await fetch(

      `${API_BASE}/subscriptions/${id}/price-hikes/dismiss`,

      {

        method:
          "POST",

        credentials:
          "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  return parseResponse(
    response
  );

}


// =====================================================
// GET ANALYTICS
//
// GET /api/analytics
// =====================================================

export async function getAnalytics() {

  const response =
    await fetch(

      `${API_BASE}/analytics`,

      {

        method:
          "GET",

        credentials:
          "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  return parseResponse(
    response
  );

}


// =====================================================
// GET GMAIL STATUS
//
// GET /api/gmail/status
// =====================================================

export async function getGmailStatus() {

  const response =
    await fetch(

      `${API_BASE}/gmail/status`,

      {

        method:
          "GET",

        credentials:
          "include",

        headers: {

          Accept:
            "application/json"

        }

      }

    );


  return parseResponse(
    response
  );

}


// =====================================================
// GMAIL CONNECT URL
// =====================================================

export function gmailConnectUrl(

  redirect = "/dashboard"

) {

  return (

    `${API_BASE}/gmail/connect`

    +

    `?redirect=${encodeURIComponent(
      redirect
    )}`

  );

}


// =====================================================
// CSV BANK STATEMENT UPLOAD
//
// POST /api/statements/upload
// =====================================================

export function uploadStatement(

  file,

  onProgress

) {

  return new Promise(

    (
      resolve,
      reject
    ) => {


      if (!file) {

        reject(

          new Error(
            "Please select a CSV file."
          )

        );

        return;

      }


      const formData =
        new FormData();


      formData.append(

        "file",

        file

      );


      const xhr =
        new XMLHttpRequest();


      xhr.open(

        "POST",

        `${API_BASE}/statements/upload`

      );


      xhr.withCredentials =
        true;


      // ===============================================
      // UPLOAD PROGRESS
      // ===============================================

      xhr.upload.onprogress =

        event => {


          if (

            event.lengthComputable

            &&

            typeof onProgress ===
              "function"

          ) {


            const percent =

              Math.round(

                (
                  event.loaded /
                  event.total
                )

                *

                100

              );


            onProgress(
              percent
            );

          }

        };


      // ===============================================
      // UPLOAD COMPLETE
      // ===============================================

      xhr.onload = () => {

        let data = null;


        try {

          data =
            JSON.parse(
              xhr.responseText
            );

        } catch {

          data =
            xhr.responseText;

        }


        if (

          xhr.status >= 200

          &&

          xhr.status < 300

        ) {

          resolve(
            data
          );

          return;

        }


        const message =

          typeof data === "object"

          &&

          data !== null

            ? data.message ||
              data.error ||
              "Upload failed"

            : data ||
              "Upload failed";


        const error =
          new Error(
            message
          );


        error.status =
          xhr.status;


        reject(
          error
        );

      };


      // ===============================================
      // NETWORK ERROR
      // ===============================================

      xhr.onerror = () => {

        reject(

          new Error(

            "Network error while uploading statement."

          )

        );

      };


      xhr.send(
        formData
      );

    }

  );

}