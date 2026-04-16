import { createBrowserRouter } from "react-router";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminReportsPage from "./pages/AdminReportsPage";
import DonorDashboard from "./pages/DonorDashboard";
import HospitalDashboard from "./pages/HospitalDashboard";
import HospitalReportsPage from "./pages/HospitalReportsPage";
import NotFoundPage from "./pages/NotFoundPage";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: LandingPage,
  },
  {
    path: "/login",
    Component: LoginPage,
  },
  {
    path: "/signup",
    Component: SignupPage,
  },
  {
    path: "/forgot-password",
    Component: ForgotPasswordPage,
  },
  {
    path: "/admin",
    Component: AdminDashboard,
  },
  {
    path: "/admin/reports",
    Component: AdminReportsPage,
  },
  {
    path: "/admin/report",
    Component: AdminReportsPage,
  },
  {
    path: "/donor",
    Component: DonorDashboard,
  },
  {
    path: "/hospital",
    Component: HospitalDashboard,
  },
  {
    path: "/hospital/reports",
    Component: HospitalReportsPage,
  },
  {
    path: "/hospital/report",
    Component: HospitalReportsPage,
  },
  {
    path: "/reports",
    Component: NotFoundPage,
  },
  {
    path: "/receiver",
    Component: DonorDashboard, // Receivers use same dashboard as donors for simplicity
  },
  {
    path: "*",
    Component: NotFoundPage,
  },
]);
