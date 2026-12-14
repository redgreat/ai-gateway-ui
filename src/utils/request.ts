import axios from 'axios'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 30000,
})

request.interceptors.response.use(
  (resp) => resp,
  (error) => {
    // 统一在此处理 401 / error.code；业务页勿散落
    return Promise.reject(error)
  },
)

export default request
