import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../utils/api';
import Button from '../components/Button';
import { FiUser, FiLock } from 'react-icons/fi';
import './Login.css';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginType, setLoginType] = useState('researcher');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const credentials = { username, password };
      let response;
      
      if (loginType === 'office') {
        response = await authAPI.loginOffice(credentials);
      } else if (loginType === 'admin') {
        response = await authAPI.loginAdmin(credentials);
      } else {
        response = await authAPI.loginResearcher(credentials);
      }

      const { token, user } = response.data;
      login(user, token);
      
      if (loginType === 'office') {
        navigate('/office');
      } else if (loginType === 'admin') {
        navigate('/admin');
      } else {
        navigate('/researcher');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">Scientific Publication</h1>
          <p className="login-subtitle">Management System</p>
        </div>

        <div className="login-tabs">
          <button 
            className={`tab ${loginType === 'researcher' ? 'active' : ''}`}
            onClick={() => setLoginType('researcher')}
          >
            Researcher
          </button>
          <button 
            className={`tab ${loginType === 'office' ? 'active' : ''}`}
            onClick={() => setLoginType('office')}
          >
            Office
          </button>
          <button 
            className={`tab ${loginType === 'admin' ? 'active' : ''}`}
            onClick={() => setLoginType('admin')}
          >
            Admin
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label htmlFor="username">
              <FiUser className="label-icon" /> Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="Enter your username"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">
              <FiLock className="label-icon" /> Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              className="form-input"
            />
          </div>

          <Button 
            type="submit" 
            variant="primary" 
            size="large" 
            disabled={loading}
            className="login-button"
          >
            {loading ? 'Logging in...' : 'Login'}
          </Button>
        </form>

        <div className="login-footer">
          <p className="demo-info">Demo Credentials:</p>
          <p><strong>Researcher:</strong> researcher1 / password</p>
          <p><strong>Office:</strong> office1_user / password</p>
          <p><strong>Admin:</strong> admin / password</p>
        </div>
      </div>
    </div>
  );
};

export default Login;