import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:5000/api' });

API.interceptors.request.use((req) => {
    if (localStorage.getItem('user')) {
        const user = JSON.parse(localStorage.getItem('user'));
        req.headers.Authorization = `Bearer ${user.token}`;
    }
    return req;
});

export const deleteTransaction = (id) => API.delete(`/expense/delete/${id}`);
export const updateTransaction = (id, data) => API.put(`/expense/update/${id}`, data);

export default API;
