import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import AdminPanel from "./pages/AdminPanel";
import Listening from "./pages/Listening";
import Listening_2 from "./pages/Listening_2";
import Reading from "./pages/Reading";
import Reading_2 from "./pages/Reading_2";
import Writing from "./pages/Writing";
import Writing_2 from "./pages/Writing_2";
import Speaking from "./pages/Speaking";
import MockExam from "./pages/MockExam";
import MocExamtest from "./pages/MocExamtest";
import Account from "./pages/Account";

class ResilientPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error("Asosiy sahifada xatolik, zaxira (_2) sahifaga o'tilmoqda:", error, info);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed && this.props.fallback) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function ProtectedLayout({ children }) {
  const { user } = useApp();

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Sidebar />
      <main className="flex-1 min-w-0 min-h-0 overflow-y-auto">{children}</main>
    </div>
  );
}

function MockExamRoute({ children }) {
  const { user } = useApp();

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {children}
    </div>
  );
}

function AdminRoute({ children }) {
  const { user } = useApp();

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/listening" replace />;
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {children}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<Auth />} />

          <Route
            path="/listening"
            element={
              <ProtectedLayout>
                <ResilientPage resetKey="/listening" fallback={<Listening_2 />}>
                  <Listening />
                </ResilientPage>
              </ProtectedLayout>
            }
          />
          <Route
            path="/reading"
            element={
              <ProtectedLayout>
                <ResilientPage resetKey="/reading" fallback={<Reading_2 />}>
                  <Reading />
                </ResilientPage>
              </ProtectedLayout>
            }
          />
          <Route
            path="/writing"
            element={
              <ProtectedLayout>
                <ResilientPage resetKey="/writing" fallback={<Writing_2 />}>
                  <Writing />
                </ResilientPage>
              </ProtectedLayout>
            }
          />
          <Route
            path="/speaking"
            element={
              <ProtectedLayout>
                <Speaking />
              </ProtectedLayout>
            }
          />
          <Route
            path="/mock-exam"
            element={
              <ProtectedLayout>
                <MockExam />
              </ProtectedLayout>
            }
          />

          {/* Mutlaqo alohida test beti */}
          <Route
            path="/moc-exam-test"
            element={
              <MockExamRoute>
                <MocExamtest />
              </MockExamRoute>
            }
          />

          <Route
            path="/account"
            element={
              <ProtectedLayout>
                <Account />
              </ProtectedLayout>
            }
          />

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminPanel />
              </AdminRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}