import {
  useEffect,
  useState
} from "react";

import {
  Navigate,
  Outlet,
  useLocation
} from "react-router-dom";

import {
  getCurrentUser
} from "../api/auth";

import PageLoader from "./PageLoader";


export default function ProtectedRoute({
  children
}) {

  const location =
    useLocation();


  const [
    authenticated,
    setAuthenticated
  ] = useState(null);


  useEffect(() => {

    let cancelled = false;


    async function checkAuthentication() {

      try {

        await getCurrentUser();


        if (!cancelled) {

          setAuthenticated(true);
        }

      } catch (error) {

        console.error(
          "Authentication check failed:",
          error
        );


        if (!cancelled) {

          setAuthenticated(false);
        }
      }
    }


    checkAuthentication();


    return () => {

      cancelled = true;
    };

  }, []);


  /*
   * Waiting for:
   *
   * GET /api/auth/me
   */

  if (authenticated === null) {

    return <PageLoader />;
  }


  /*
   * No JWT cookie,
   * expired JWT,
   * invalid JWT
   */

  if (!authenticated) {

    const redirect =
      encodeURIComponent(
        location.pathname +
        location.search
      );


    return (
      <Navigate
        to={`/login?redirect=${redirect}`}
        replace
      />
    );
  }


  /*
   * JWT is valid.
   *
   * Used two ways:
   *
   * - <ProtectedRoute><Dashboard/></ProtectedRoute> (children passed directly)
   * - <Route element={<ProtectedRoute/>}>...</Route> as a shared layout
   *   route, so the auth check runs ONCE per visit to the protected area
   *   instead of once per navigation between protected pages (each of
   *   which used to remount its own ProtectedRoute and re-fetch /auth/me).
   */

  return children ?? <Outlet />;
}