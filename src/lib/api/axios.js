
import axios from 'axios';
import baseUrl from '../../Components/services/baseUrl';

const instance = axios.create({
  baseURL: `${baseUrl}/api`,
  withCredentials: true, // the API authenticates with the login cookie
});

export default instance;
