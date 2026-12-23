import { NavLink, useNavigate } from 'react-router-dom';

function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

  function logout() {
    onLogout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <span className="logo">Sweety</span>
      {user && (
        <>
          <div className="nav-links">
            {user.role === 'doctor' ? (
              <NavLink to="/doctor">My patients</NavLink>
            ) : (
              <>
                <NavLink to="/" end>
                  Readings
                </NavLink>
                <NavLink to="/reports">Reports</NavLink>
              </>
            )}
          </div>
          <div className="nav-user">
            <span>Hi, {user.name}</span>
            <button className="small secondary" onClick={logout}>
              Log out
            </button>
          </div>
        </>
      )}
    </nav>
  );
}

export default Navbar;
