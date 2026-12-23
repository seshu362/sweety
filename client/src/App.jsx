import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import DoctorDashboard from './pages/DoctorDashboard';

function getSavedUser() {
  const saved = localStorage.getItem('user');
  return saved ? JSON.parse(saved) : null;
}

function App() {
  const [user, setUser] = useState(getSavedUser());

  function handleLogin(token, userData) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  const home = user && user.role === 'doctor' ? '/doctor' : '/';

  return (
    <BrowserRouter>
      <Navbar user={user} onLogout={handleLogout} />
      <main>
        <Routes>
          <Route path="/login" element={user ? <Navigate to={home} /> : <Login onLogin={handleLogin} />} />
          <Route path="/signup" element={user ? <Navigate to={home} /> : <Signup onLogin={handleLogin} />} />

          {!user && <Route path="*" element={<Navigate to="/login" />} />}

          {user && user.role === 'patient' && (
            <>
              <Route path="/" element={<Dashboard />} />
              <Route path="/reports" element={<Reports />} />
            </>
          )}

          {user && user.role === 'doctor' && <Route path="/doctor" element={<DoctorDashboard />} />}

          {user && <Route path="*" element={<Navigate to={home} />} />}
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;
