import { useState } from 'react';
import logo from '../../assets/images/logo-dark.png'
import axios from 'axios';
import baseUrl from '../../Components/services/baseUrl';
const Login = () => {
  // State to handle form data
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  // State to handle errors
  const [error, setError] = useState('');

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${baseUrl}/api/auth/login-showroom-manager`, formData, { withCredentials: true });
      // NOTE: Sensitive data (userId) is stored in localStorage for simplicity.
      // For production, consider using encrypted storage (e.g., sessionStorage with encryption,
      // or HttpOnly cookies) to avoid exposing sensitive data to XSS attacks.
      localStorage.setItem("userId", JSON.stringify(response.data.userId));
      window.location.href = '/'
      // Handle successful login (e.g., redirect to dashboard)
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Login failed');
      console.error('Error during login:', err);
    }
  };
  return (
    <div className="min-h-screen grid place-items-center bg-neutral px-4">
      <div className="card bg-base-100 w-full max-w-sm shadow-xl">
        <form onSubmit={handleSubmit} className="card-body gap-4">
          <img className="h-10 mx-auto object-contain" src={logo} alt="Estarch" />
          <div className="text-center">
            <h1 className="text-xl font-semibold">Showroom POS</h1>
            <p className="text-sm text-slate-500">Sign in with your manager account</p>
          </div>
          <label className="form-control w-full">
            <span className="label-text mb-1 font-medium">Email</span>
            <input id="email" name="email" type="email" autoComplete="username" placeholder="manager@estarch.com"
              value={formData.email} onChange={handleChange} required className="input input-bordered w-full" />
          </label>
          <label className="form-control w-full">
            <span className="label-text mb-1 font-medium">Password</span>
            <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Enter password"
              value={formData.password} onChange={handleChange} required className="input input-bordered w-full" />
          </label>
          {error && <div role="alert" className="alert alert-error text-sm py-2">{error}</div>}
          <button className="btn btn-primary w-full">Sign in</button>
        </form>
      </div>
    </div>
  );
};

export default Login;
