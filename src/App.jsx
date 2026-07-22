import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import Home from "./pages/Home";

import Login from "./pages/Login";

import Signup from "./pages/Signup";

import ForgotPassword
  from "./pages/ForgotPassword";

import ResetPassword
  from "./pages/ResetPassword";

import Dashboard
  from "./pages/Dashboard";

import Subscriptions
  from "./pages/Subscriptions";

import Alerts
  from "./pages/Alerts";

import Insights
  from "./pages/Insights";

import Profile
  from "./pages/Profile";

import ProtectedRoute
  from "./components/ProtectedRoute";

import RouteLoader
  from "./components/RouteLoader";


function App() {

  return (

    <BrowserRouter>

      <RouteLoader>

        <Routes>


          <Route
            path="/"
            element={<Home />}
          />


          <Route
            path="/login"
            element={<Login />}
          />


          <Route
            path="/signup"
            element={<Signup />}
          />


          <Route

            path="/forgot-password"

            element={
              <ForgotPassword />
            }

          />


          <Route

            path="/reset-password"

            element={
              <ResetPassword />
            }

          />


          {/*
            Shared layout route: ProtectedRoute mounts ONCE for this
            whole group and stays mounted while navigating between
            /dashboard, /subscriptions, /alerts, /insights, /profile -
            it no longer re-runs the /auth/me check (and re-shows its
            own loading screen) on every single in-app navigation.
          */}

          <Route element={<ProtectedRoute />}>

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

            <Route
              path="/subscriptions"
              element={<Subscriptions />}
            />

            <Route
              path="/alerts"
              element={<Alerts />}
            />

            <Route
              path="/insights"
              element={<Insights />}
            />

            <Route
              path="/profile"
              element={<Profile />}
            />

          </Route>


          <Route

            path="*"

            element={<Home />}

          />


        </Routes>

      </RouteLoader>

    </BrowserRouter>

  );
}


export default App;
