import axios from 'axios'

const BASE = 'http://localhost:4000/api'
export const api = axios.create({ baseURL: BASE })
