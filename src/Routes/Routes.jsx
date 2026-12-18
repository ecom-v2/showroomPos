import {
  createBrowserRouter,
} from "react-router-dom";
import PosOrders from "../Pages/POS/PosOrders";
import Login from "../Pages/Login/Login";
import AdminProtected from "./AdminProtected";
import Dashboard from "../Pages/Dashboard/Dashboard";
import Invoice from "../Pages/Invoice/Invoice";
import ProductList from "../Pages/Account/ProductList";
import ClosingCash from "../Pages/ClosingCash/ClosingCash";
import AppShell from "../Components/AppShell";
import Profile from "../Pages/Profile/Profile";
import Team from "../Pages/Team/Team";
import Attendance from "../Pages/Attendance/Attendance";
import TeamEmployee from "../Pages/Team/TeamEmployee";





export const router = createBrowserRouter([
  {
    element: <AdminProtected><AppShell /></AdminProtected>,
    children: [
      { path: "/", element: <Dashboard /> },
      { path: "/invoice/:id", element: <Invoice /> },
      { path: "/account", element: <ProductList /> },
      { path: "/closing-cash", element: <ClosingCash /> },
      { path: "/team", element: <Team /> },
      { path: "/attendance", element: <Attendance /> },
      { path: "/team/:id", element: <TeamEmployee /> },
      { path: "/profile", element: <Profile /> },
    ],
  },
  { path: "/pos", element: <AdminProtected><PosOrders /></AdminProtected> },
  { path: "/login", element: <Login /> },
]);
