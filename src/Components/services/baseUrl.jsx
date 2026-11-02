//  const baseUrl = 'https://api.v1.estarch.online'
//  const baseUrl = 'http://localhost:5000'
// const baseUrl = 'https://estarch-server-presonal.onrender.com'
//  const baseUrl = 'https://api.main.estarch.online'
// const baseUrl = 'https://api.test.backend.estarch.com.bd'
// Override for local work with VITE_API_URL (e.g. in .env.local); defaults to production.
const baseUrl = import.meta.env.VITE_API_URL || 'https://api.estarch.online'
//  const baseUrl = 'https://demo-backend.estarch.online'
 export default baseUrl;