const API_GATEWAY_BASE_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:8090/api'

const API_BASE_URLS = {
  auth: `${API_GATEWAY_BASE_URL}/auth`,
  customer: `${API_GATEWAY_BASE_URL}/customers`,
  staff: `${API_GATEWAY_BASE_URL}/staff`,
  payment: `${API_GATEWAY_BASE_URL}/payment`,
  maintenance: `${API_GATEWAY_BASE_URL}/maintenance`,
  admin: `${API_GATEWAY_BASE_URL}/admin`,
  gateway: API_GATEWAY_BASE_URL,
  inventory: `${API_GATEWAY_BASE_URL}/inventory`,
  parts: `${API_GATEWAY_BASE_URL}/parts`
}

function getAuthToken() {
  return localStorage.getItem('authToken')
}

function setAuthToken(token) {
  localStorage.setItem('authToken', token)
}

function removeAuthToken() {
  localStorage.removeItem('authToken')
}

async function apiCall(url, options = {}) {
  const token = getAuthToken()
  
  console.log('🌐 API CALL:', {
    url,
    method: options.method || 'GET',
    hasToken: !!token,
    tokenPreview: token ? token.substring(0, 20) + '...' : 'none'
  })
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    }
  }

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers
    }
  }

  try {
    const response = await fetch(url, config)
    
    console.log('🌐 API RESPONSE:', {
      url,
      status: response.status,
      ok: response.ok
    })
    
    if (!response.ok) {
      if (response.status === 401) {
        const authToken = getAuthToken()
        if (authToken && authToken !== 'local-token' && authToken !== 'admin-token') {
          removeAuthToken()
          window.location.href = '/login'
        }
        throw new Error('Unauthorized')
      }
      
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`
      try {
        const errorData = await response.text()
        if (errorData) {
          try {
            const errorJson = JSON.parse(errorData)
            errorMessage = errorJson.message || errorJson.error || errorData || errorMessage
          } catch (e) {
            errorMessage = errorData || errorMessage
          }
        }
      } catch (e) {
        console.warn('Could not parse error response:', e)
      }
      
      const error = new Error(errorMessage)
      error.status = response.status
      throw error
    }
    
    return await response.json()
  } catch (error) {
    console.error('API Call Error:', error)
    throw error
  }
}

export const authAPI = {
  /**
   * Đăng nhập vào hệ thống
   * @param {string} email - Email đăng nhập
   * @param {string} password - Mật khẩu
   * @returns {Promise<object>} Thông tin user và token
   */
  login: async (email, password) => {
    const response = await fetch(`${API_BASE_URLS.auth}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Login failed: ${errorText}`)
    }
    
    const data = await response.json()
    
    if (data.token) {
      setAuthToken(data.token)
    }
    
    return data
  },

  /**
   * Đăng ký tài khoản mới
   * @param {object} userData - Thông tin user (email, password, fullName, ...)
   * @returns {Promise<object>} Thông tin user và token
   */
  register: async (userData) => {
    const response = await fetch(`${API_BASE_URLS.auth}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(userData)
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Registration failed: ${errorText}`)
    }
    
    const data = await response.json()
    
    if (data.token) {
      setAuthToken(data.token)
    }
    
    return data
  },

  /**
   * Lấy thông tin user hiện tại từ token
   * @returns {Promise<object>} Thông tin user
   */
  getMe: async () => {
    return apiCall(`${API_BASE_URLS.auth}/me`)
  },

  /**
   * Đăng xuất - xóa token khỏi localStorage
   */
  logout: () => {
    removeAuthToken()
  },

  /**
   * Đổi mật khẩu
   * @param {string} currentPassword - Mật khẩu hiện tại
   * @param {string} newPassword - Mật khẩu mới
   * @returns {Promise<object>} Kết quả đổi mật khẩu
   */
  changePassword: async (currentPassword, newPassword) => {
    return apiCall(`${API_BASE_URLS.auth}/change-password`, {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    })
  },
  
  /**
   * Gửi OTP để reset mật khẩu
   * @param {string} email - Email cần reset mật khẩu
   * @returns {Promise<object>} Kết quả gửi OTP
   */
  sendOTP: async (email) => {
    const response = await fetch(`${API_BASE_URLS.auth}/forgot-password/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email })
    })
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to send OTP')
    }
    
    return await response.json()
  },
  
  /**
   * Xác thực OTP
   * @param {string} email - Email đã gửi OTP
   * @param {string} otp - Mã OTP nhận được
   * @returns {Promise<object>} Kết quả xác thực
   */
  verifyOTP: async (email, otp) => {
    const response = await fetch(`${API_BASE_URLS.auth}/forgot-password/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, otp })
    })
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to verify OTP')
    }
    
    return await response.json()
  },
  
  /**
   * Đặt lại mật khẩu sau khi xác thực OTP
   * @param {string} email - Email cần reset
   * @param {string} otp - Mã OTP đã xác thực
   * @param {string} newPassword - Mật khẩu mới
   * @returns {Promise<object>} Kết quả reset mật khẩu
   */
  resetPassword: async (email, otp, newPassword) => {
    const response = await fetch(`${API_BASE_URLS.auth}/forgot-password/reset`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, otp, newPassword })
    })
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to reset password')
    }
    
    return await response.json()
  }
}

export const customerAPI = {
  /**
   * Lấy thông tin profile của khách hàng hiện tại
   * @returns {Promise<object>} Thông tin profile
   */
  getProfile: () => {
    return apiCall(`${API_BASE_URLS.customer}/profile`)
  },

  /**
   * Cập nhật thông tin profile
   * @param {object} profileData - Dữ liệu profile cần cập nhật
   * @returns {Promise<object>} Profile đã cập nhật
   */
  updateProfile: (profileData) => {
    return apiCall(`${API_BASE_URLS.customer}/profile`, {
      method: 'PUT',
      body: JSON.stringify(profileData)
    })
  },

  /**
   * Lấy danh sách tất cả xe của khách hàng
   * @returns {Promise<Array>} Danh sách xe
   */
  getVehicles: () => {
    return apiCall(`${API_BASE_URLS.customer}/vehicles`)
  },

  /**
   * Đăng ký xe mới
   * @param {object} vehicleData - Thông tin xe (brand, model, licensePlate, ...)
   * @returns {Promise<object>} Thông tin xe đã tạo
   */
  createVehicle: (vehicleData) => {
    return apiCall(`${API_BASE_URLS.customer}/vehicles`, {
      method: 'POST',
      body: JSON.stringify(vehicleData)
    })
  },

  /**
   * Cập nhật thông tin xe (toàn bộ)
   * @param {number} vehicleId - ID của xe
   * @param {object} vehicleData - Dữ liệu xe mới
   * @returns {Promise<object>} Xe đã cập nhật
   */
  updateVehicle: (vehicleId, vehicleData) => {
    return apiCall(`${API_BASE_URLS.customer}/vehicles/${vehicleId}`, {
      method: 'PUT',
      body: JSON.stringify(vehicleData)
    })
  },

  /**
   * Cập nhật xe (từng phần) - dùng cho cập nhật số km
   * @param {number} vehicleId - ID của xe
   * @param {object} partialData - Dữ liệu cần cập nhật (ví dụ: { odometerKm: 10000 })
   * @returns {Promise<object>} Xe đã cập nhật
   */
  patchVehicle: (vehicleId, partialData) => {
    return apiCall(`${API_BASE_URLS.customer}/vehicles/${vehicleId}`, {
      method: 'PATCH',
      body: JSON.stringify(partialData)
    })
  },

  /**
   * Xóa xe khỏi hệ thống
   * @param {number} vehicleId - ID của xe cần xóa
   * @returns {Promise<object>} Kết quả xóa
   */
  deleteVehicle: (vehicleId) => {
    return apiCall(`${API_BASE_URLS.customer}/vehicles/${vehicleId}`, {
      method: 'DELETE'
    })
  },

  /**
   * Lấy danh sách tất cả dịch vụ
   * @returns {Promise<Array>} Danh sách dịch vụ
   */
  getServices: () => {
    return apiCall(`${API_BASE_URLS.customer}/services`)
  },

  /**
   * Lấy danh sách loại dịch vụ (categories)
   * @returns {Promise<Array>} Danh sách categories
   */
  getServiceCategories: () => {
    return apiCall(`${API_BASE_URLS.customer}/services/categories`)
  },

  /**
   * Lấy danh sách dịch vụ theo loại
   * @param {string} category - Loại dịch vụ (battery, charging, motor, ...)
   * @returns {Promise<Array>} Danh sách dịch vụ
   */
  getServicesByCategory: (category) => {
    return apiCall(`${API_BASE_URLS.customer}/services?category=${encodeURIComponent(category)}`)
  },

  /**
   * Lấy danh sách trung tâm dịch vụ
   * @returns {Promise<Array>} Danh sách trung tâm dịch vụ
   */
  getServiceCenters: () => {
    return apiCall(`${API_BASE_URLS.customer}/service-centers`)
  },

  /**
   * Lấy danh sách lịch hẹn của khách hàng
   * @returns {Promise<Array>} Danh sách lịch hẹn
   */
  getAppointments: () => {
    return apiCall(`${API_BASE_URLS.customer}/appointments`)
  },

  /**
   * Tạo lịch hẹn mới
   * @param {object} appointmentData - Thông tin lịch hẹn (vehicleId, serviceId, requestedDateTime, ...)
   * @returns {Promise<object>} Lịch hẹn đã tạo
   */
  createAppointment: (appointmentData) => {
    return apiCall(`${API_BASE_URLS.customer}/appointments`, {
      method: 'POST',
      body: JSON.stringify(appointmentData)
    })
  },

  /**
   * Hủy lịch hẹn
   * @param {number} appointmentId - ID của lịch hẹn
   * @returns {Promise<object>} Kết quả hủy
   */
  cancelAppointment: (appointmentId) => {
    return apiCall(`${API_BASE_URLS.customer}/appointments/${appointmentId}`, {
      method: 'DELETE'
    })
  },

  /**
   * Lấy lịch sử theo dõi dịch vụ
   * @returns {Promise<Array>} Lịch sử tracking
   */
  getTrackingHistory: () => {
    return apiCall(`${API_BASE_URLS.customer}/tracking/history`)
  },
  
  /**
   * Đánh dấu lịch hẹn đã thanh toán
   * @param {number} appointmentId - ID của lịch hẹn
   * @returns {Promise<object>} Kết quả
   */
  markAppointmentAsPaid: (appointmentId) => {
    return apiCall(`${API_BASE_URLS.customer}/appointments/${appointmentId}/mark-paid`, {
      method: 'PATCH'
    })
  },

  /**
   * Lấy danh sách thanh toán đang chờ (lịch hẹn và gói dịch vụ)
   * @returns {Promise<Array>} Danh sách thanh toán chờ
   */
  getPendingPayments: () => {
    return apiCall(`${API_BASE_URLS.customer}/payments/pending`)
  },

  /**
   * Lấy tất cả thanh toán (dành cho admin)
   * @returns {Promise<Array>} Danh sách tất cả thanh toán
   */
  getAllPayments: () => {
    return apiCall(`${API_BASE_URLS.customer}/payments/all`)
  },

  /**
   * Đánh dấu thanh toán đã hoàn thành
   * @param {number} paymentId - ID của thanh toán
   * @returns {Promise<object>} Kết quả
   */
  markPaymentAsPaid: (paymentId) => {
    return apiCall(`${API_BASE_URLS.customer}/payments/${paymentId}/mark-paid`, {
      method: 'PATCH'
    })
  },

  /**
   * Đồng bộ thanh toán gói dịch vụ (tạo payment cho các subscription hiện có)
   * @returns {Promise<object>} Kết quả đồng bộ
   */
  syncSubscriptionPayments: () => {
    return apiCall(`${API_BASE_URLS.customer}/payments/sync-subscription-payments`, {
      method: 'POST'
    })
  }
}

export const paymentAPI = {
  /**
   * Khởi tạo thanh toán mới
   * @param {object} paymentData - Thông tin thanh toán
   * @returns {Promise<object>} Thông tin payment đã tạo
   */
  initiatePayment: (paymentData) => {
    return apiCall(`${API_BASE_URLS.payment}/initiate`, {
      method: 'POST',
      body: JSON.stringify(paymentData)
    })
  },

  /**
   * Xác thực thanh toán
   * @param {number} paymentId - ID của payment
   * @param {string} verificationCode - Mã xác thực
   * @returns {Promise<object>} Kết quả xác thực
   */
  verifyPayment: (paymentId, verificationCode) => {
    return apiCall(`${API_BASE_URLS.payment}/verify`, {
      method: 'POST',
      body: JSON.stringify({ paymentId, verificationCode })
    })
  },

  /**
   * Lấy thông tin chi tiết payment
   * @param {number} paymentId - ID của payment
   * @returns {Promise<object>} Thông tin payment
   */
  getPayment: (paymentId) => {
    return apiCall(`${API_BASE_URLS.payment}/${paymentId}`)
  },

  /**
   * Lấy danh sách payments của user hiện tại
   * @returns {Promise<Array>} Danh sách payments
   */
  getMyPayments: () => {
    return apiCall(`${API_BASE_URLS.payment}/my-payments`)
  }
}

export const adminAPI = {
  /**
   * Lấy thống kê tổng quan dashboard
   * @returns {Promise<object>} Thống kê dashboard
   */
  getDashboard: () => {
    return apiCall(`${API_BASE_URLS.admin}/dashboard`)
  },
  /**
   * Lấy hoạt động gần đây (bookings + completed receipts)
   * @returns {Promise<Array>} Danh sách hoạt động
   */
  getActivities: () => {
    return apiCall(`${API_BASE_URLS.admin}/activities`)
  },
  /**
   * Lấy số lượng nhân viên (role = staff)
   * @returns {Promise<number>} Số lượng nhân viên
   */
  getStaffCount: () => {
    return apiCall(`${API_BASE_URLS.admin}/staff-count`)
  },
  /**
   * Kiểm tra trạng thái service
   * @returns {Promise<object>} Trạng thái health
   */
  health: () => {
    return apiCall(`${API_BASE_URLS.admin}/health`)
  }
}

export const staffAPI = {
  /**
   * Đăng nhập nhân viên (sử dụng cùng AuthService như customer)
   * @param {string} email - Email đăng nhập
   * @param {string} password - Mật khẩu
   * @returns {Promise<object>} Thông tin user và token
   */
  login: async (email, password) => {
    const response = await fetch(`${API_BASE_URLS.auth}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Staff login failed: ${errorText}`)
    }
    
    const data = await response.json()
    
    if (data.token) {
      setAuthToken(data.token)
    }
    
    return data
  },

  /**
   * Lấy thông tin profile nhân viên (từ User entity)
   * @returns {Promise<object>} Thông tin user
   */
  getProfile: () => {
    return apiCall(`${API_BASE_URLS.auth}/me`)
  },

  /**
   * Lấy danh sách tất cả lịch hẹn
   * @returns {Promise<Array>} Danh sách lịch hẹn
   */
  getAppointments: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/appointments`)
  },

  /**
   * Cập nhật trạng thái lịch hẹn
   * @param {number} appointmentId - ID của lịch hẹn
   * @param {string} status - Trạng thái mới (pending, confirmed, received, ...)
   * @returns {Promise<object>} Lịch hẹn đã cập nhật
   */
  updateAppointmentStatus: async (appointmentId, status) => {
    return await apiCall(`${API_BASE_URLS.staff}/appointments/${appointmentId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    })
  },

  /**
   * Lấy danh sách tất cả khách hàng
   * @returns {Promise<Array>} Danh sách khách hàng
   */
  getCustomers: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/customers`)
  },

  /**
   * Lấy thông tin chi tiết khách hàng
   * @param {number} customerId - ID của khách hàng
   * @returns {Promise<object>} Thông tin khách hàng
   */
  getCustomer: async (customerId) => {
    return await apiCall(`${API_BASE_URLS.staff}/customers/${customerId}`)
  },

  /**
   * Lấy danh sách tất cả xe
   * @returns {Promise<Array>} Danh sách xe
   */
  getVehicles: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/vehicles`)
  },

  /**
   * Lấy thông tin chi tiết xe
   * @param {number} vehicleId - ID của xe
   * @returns {Promise<object>} Thông tin xe
   */
  getVehicle: async (vehicleId) => {
    return await apiCall(`${API_BASE_URLS.staff}/vehicles/${vehicleId}`)
  },

  /**
   * Lấy lịch sử bảo dưỡng của xe
   * @param {number} vehicleId - ID của xe
   * @returns {Promise<Array>} Lịch sử bảo dưỡng
   */
  getVehicleHistory: async (vehicleId) => {
    return await apiCall(`${API_BASE_URLS.staff}/vehicles/${vehicleId}/history`)
  },

  /**
   * Lấy danh sách kỹ thuật viên
   * @returns {Promise<Array>} Danh sách kỹ thuật viên
   */
  getTechnicians: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/technicians`)
  },

  /**
   * Lấy danh sách nhân viên (role=staff)
   * @returns {Promise<Array>} Danh sách nhân viên
   */
  getStaffMembers: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/staff-members`)
  },

  /**
   * Tạo user mới (staff hoặc technician)
   * @param {object} userData - Thông tin user (email, password, fullName, role, ...)
   * @returns {Promise<object>} User đã tạo
   */
  createUser: async (userData) => {
    return await apiCall(`${API_BASE_URLS.staff}/users`, {
      method: 'POST',
      body: JSON.stringify(userData)
    })
  },

  /**
   * Cập nhật thông tin user
   * @param {number} userId - ID của user
   * @param {object} payload - Dữ liệu cần cập nhật
   * @returns {Promise<object>} User đã cập nhật
   */
  updateUser: async (userId, payload) => {
    return await apiCall(`${API_BASE_URLS.staff}/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    })
  },

  /**
   * Xóa user khỏi hệ thống
   * @param {number} userId - ID của user
   * @returns {Promise<object>} Kết quả xóa
   */
  deleteUser: async (userId) => {
    return await apiCall(`${API_BASE_URLS.staff}/users/${userId}`, {
      method: 'DELETE'
    })
  },

  /**
   * Tạo phân công công việc cho kỹ thuật viên
   * @param {object} assignmentData - Thông tin phân công
   * @returns {Promise<object>} Assignment đã tạo
   */
  createAssignment: async (assignmentData) => {
    return await apiCall(`${API_BASE_URLS.staff}/assignments`, {
      method: 'POST',
      body: JSON.stringify(assignmentData)
    })
  },

  /**
   * Lấy danh sách tất cả phân công
   * @returns {Promise<Array>} Danh sách phân công
   */
  getAssignments: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/assignments`)
  },

  /**
   * Lấy thông tin chi tiết phân công
   * @param {number} assignmentId - ID của assignment
   * @returns {Promise<object>} Thông tin assignment
   */
  getAssignment: async (assignmentId) => {
    return await apiCall(`${API_BASE_URLS.staff}/assignments/${assignmentId}`)
  },

  /**
   * Cập nhật trạng thái phân công
   * @param {number} assignmentId - ID của assignment
   * @param {string} status - Trạng thái mới
   * @returns {Promise<object>} Assignment đã cập nhật
   */
  updateAssignmentStatus: async (assignmentId, status) => {
    return await apiCall(`${API_BASE_URLS.staff}/assignments/${assignmentId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    })
  },

  /**
   * Tạo phiếu tiếp nhận dịch vụ
   * @param {object} receiptData - Thông tin phiếu tiếp nhận
   * @returns {Promise<object>} Phiếu tiếp nhận đã tạo
   */
  createServiceReceipt: async (receiptData) => {
    return await apiCall(`${API_BASE_URLS.staff}/service-receipts`, {
      method: 'POST',
      body: JSON.stringify(receiptData)
    })
  },

  /**
   * Lấy danh sách tất cả phiếu tiếp nhận
   * @returns {Promise<Array>} Danh sách phiếu tiếp nhận
   */
  getServiceReceipts: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/service-receipts`)
  },

  /**
   * Lấy thông tin chi tiết phiếu tiếp nhận
   * @param {number} receiptId - ID của phiếu tiếp nhận
   * @returns {Promise<object>} Thông tin phiếu tiếp nhận
   */
  getServiceReceipt: async (receiptId) => {
    return await apiCall(`${API_BASE_URLS.staff}/service-receipts/${receiptId}`)
  },

  /**
   * Lấy phiếu tiếp nhận theo lịch hẹn
   * @param {number} appointmentId - ID của lịch hẹn
   * @returns {Promise<object>} Phiếu tiếp nhận
   */
  getServiceReceiptByAppointment: async (appointmentId) => {
    return await apiCall(`${API_BASE_URLS.staff}/service-receipts/appointment/${appointmentId}`)
  },

  /**
   * Tạo checklist bảo dưỡng
   * @param {object} checklistData - Thông tin checklist
   * @returns {Promise<object>} Checklist đã tạo
   */
  createChecklist: async (checklistData) => {
    return await apiCall(`${API_BASE_URLS.staff}/checklists`, {
      method: 'POST',
      body: JSON.stringify(checklistData)
    })
  },

  /**
   * Lấy danh sách tất cả checklist
   * @returns {Promise<Array>} Danh sách checklist
   */
  getChecklists: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/checklists`)
  },

  /**
   * Lấy thông tin chi tiết checklist
   * @param {number} checklistId - ID của checklist
   * @returns {Promise<object>} Thông tin checklist
   */
  getChecklist: async (checklistId) => {
    return await apiCall(`${API_BASE_URLS.staff}/checklists/${checklistId}`)
  },

  /**
   * Lấy checklist theo phân công
   * @param {number} assignmentId - ID của assignment
   * @returns {Promise<Array>} Danh sách checklist
   */
  getChecklistsByAssignment: async (assignmentId) => {
    return await apiCall(`${API_BASE_URLS.staff}/checklists/assignment/${assignmentId}`)
  },

  /**
   * Cập nhật checklist
   * @param {number} checklistId - ID của checklist
   * @param {object} checklistData - Dữ liệu cần cập nhật
   * @returns {Promise<object>} Checklist đã cập nhật
   */
  updateChecklist: async (checklistId, checklistData) => {
    return await apiCall(`${API_BASE_URLS.staff}/checklists/${checklistId}`, {
      method: 'PUT',
      body: JSON.stringify(checklistData)
    })
  },

  /**
   * Tạo báo cáo bảo dưỡng
   * @param {object} reportData - Thông tin báo cáo
   * @returns {Promise<object>} Báo cáo đã tạo
   */
  createMaintenanceReport: async (reportData) => {
    return await apiCall(`${API_BASE_URLS.staff}/maintenance-reports`, {
      method: 'POST',
      body: JSON.stringify(reportData)
    })
  },

  /**
   * Lấy danh sách tất cả báo cáo bảo dưỡng
   * @returns {Promise<Array>} Danh sách báo cáo
   */
  getMaintenanceReports: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/maintenance-reports`)
  },

  /**
   * Lấy thông tin chi tiết báo cáo
   * @param {number} reportId - ID của báo cáo
   * @returns {Promise<object>} Thông tin báo cáo
   */
  getMaintenanceReport: async (reportId) => {
    return await apiCall(`${API_BASE_URLS.staff}/maintenance-reports/${reportId}`)
  },

  /**
   * Lấy báo cáo theo phân công
   * @param {number} assignmentId - ID của assignment
   * @returns {Promise<Array>} Danh sách báo cáo
   */
  getMaintenanceReportsByAssignment: async (assignmentId) => {
    return await apiCall(`${API_BASE_URLS.staff}/maintenance-reports/assignment/${assignmentId}`)
  },

  /**
   * Cập nhật báo cáo bảo dưỡng
   * @param {number} reportId - ID của báo cáo
   * @param {object} reportData - Dữ liệu cần cập nhật
   * @returns {Promise<object>} Báo cáo đã cập nhật
   */
  updateMaintenanceReport: async (reportId, reportData) => {
    return await apiCall(`${API_BASE_URLS.staff}/maintenance-reports/${reportId}`, {
      method: 'PUT',
      body: JSON.stringify(reportData)
    })
  },

  /**
   * Phê duyệt báo cáo bảo dưỡng
   * @param {number} reportId - ID của báo cáo
   * @returns {Promise<object>} Báo cáo đã phê duyệt
   */
  approveMaintenanceReport: async (reportId) => {
    return await apiCall(`${API_BASE_URLS.staff}/maintenance-reports/${reportId}/approve`, {
      method: 'PUT'
    })
  },

  /**
   * Lấy danh sách tất cả phụ tùng
   * @returns {Promise<Array>} Danh sách phụ tùng
   */
  getParts: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/parts`)
  },

  /**
   * Lấy thông tin chi tiết phụ tùng
   * @param {number} partId - ID của phụ tùng
   * @returns {Promise<object>} Thông tin phụ tùng
   */
  getPart: async (partId) => {
    return await apiCall(`${API_BASE_URLS.staff}/parts/${partId}`)
  },

  /**
   * Tạo phụ tùng mới
   * @param {object} partData - Thông tin phụ tùng
   * @returns {Promise<object>} Phụ tùng đã tạo
   */
  createPart: async (partData) => {
    return await apiCall(`${API_BASE_URLS.staff}/parts`, {
      method: 'POST',
      body: JSON.stringify(partData)
    })
  },

  /**
   * Cập nhật thông tin phụ tùng
   * @param {number} partId - ID của phụ tùng
   * @param {object} partData - Dữ liệu cần cập nhật
   * @returns {Promise<object>} Phụ tùng đã cập nhật
   */
  updatePart: async (partId, partData) => {
    return await apiCall(`${API_BASE_URLS.staff}/parts/${partId}`, {
      method: 'PUT',
      body: JSON.stringify(partData)
    })
  },

  /**
   * Xóa phụ tùng
   * @param {number} partId - ID của phụ tùng
   * @returns {Promise<object>} Kết quả xóa
   */
  deletePart: async (partId) => {
    return await apiCall(`${API_BASE_URLS.staff}/parts/${partId}`, {
      method: 'DELETE'
    })
  },

  /**
   * Tạo yêu cầu phụ tùng từ kho
   * @param {object} requestData - Thông tin yêu cầu
   * @returns {Promise<object>} Yêu cầu đã tạo
   */
  createPartRequest: async (requestData) => {
    return await apiCall(`${API_BASE_URLS.staff}/part-requests`, {
      method: 'POST',
      body: JSON.stringify(requestData)
    })
  },

  /**
   * Lấy danh sách yêu cầu phụ tùng
   * @returns {Promise<Array>} Danh sách yêu cầu
   */
  getPartRequests: async () => {
    return await apiCall(`${API_BASE_URLS.staff}/part-requests`)
  }
}

export const partsInventoryAPI = {
  getInventory: () => {
    return apiCall(`${API_BASE_URLS.gateway}/inventory`)
  },
  getPart: (partId) => {
    return apiCall(`${API_BASE_URLS.gateway}/parts/${partId}`)
  },
  createPart: (data) => {
    return apiCall(`${API_BASE_URLS.gateway}/parts`, {
      method: 'POST',
      body: JSON.stringify(data)
    })
  },
  updatePart: (partId, data) => {
    return apiCall(`${API_BASE_URLS.gateway}/parts/${partId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  },
  deletePart: (partId) => {
    return apiCall(`${API_BASE_URLS.gateway}/parts/${partId}`, {
      method: 'DELETE'
    })
  },
  importStock: (partId, quantity, staffId = 1, note = 'Nhập kho từ dashboard') => {
    const params = new URLSearchParams({
      quantity: String(quantity),
      staffId: String(staffId),
      note
    }).toString()
    return apiCall(`${API_BASE_URLS.gateway}/inventory/${partId}/import?${params}`, {
      method: 'PUT'
    })
  },
  exportStock: (partId, quantity, staffId = 1, note = 'Xuất kho từ dashboard') => {
    const params = new URLSearchParams({
      quantity: String(quantity),
      staffId: String(staffId),
      note
    }).toString()
    return apiCall(`${API_BASE_URLS.gateway}/inventory/${partId}/export?${params}`, {
      method: 'PUT'
    })
  }
}

export const maintenanceAPI = {
  /**
   * Tạo phiếu dịch vụ từ lịch hẹn
   * @param {number} appointmentId - ID của lịch hẹn
   * @returns {Promise<object>} Service order đã tạo
   */
  createServiceOrderFromAppointment: async (appointmentId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/from-appointment/${appointmentId}`, {
      method: 'POST'
    })
  },

  /**
   * Tạo phiếu dịch vụ trực tiếp
   * @param {object} serviceOrderData - Thông tin phiếu dịch vụ
   * @returns {Promise<object>} Service order đã tạo
   */
  createServiceOrder: async (serviceOrderData) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders`, {
      method: 'POST',
      body: JSON.stringify(serviceOrderData)
    })
  },

  /**
   * Lấy thông tin chi tiết phiếu dịch vụ
   * @param {number} orderId - ID của service order
   * @returns {Promise<object>} Thông tin service order
   */
  getServiceOrder: async (orderId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}`)
  },

  /**
   * Lấy danh sách phiếu dịch vụ (tất cả hoặc theo trạng thái)
   * @param {string|null} status - Trạng thái cần lọc (queued, in_progress, completed, ...)
   * @returns {Promise<Array>} Danh sách service orders
   */
  getServiceOrders: async (status = null) => {
    const url = status 
      ? `${API_BASE_URLS.maintenance}/service-orders?status=${status}`
      : `${API_BASE_URLS.maintenance}/service-orders`
    return await apiCall(url)
  },

  /**
   * Cập nhật trạng thái phiếu dịch vụ
   * @param {number} orderId - ID của service order
   * @param {string} status - Trạng thái mới (queued, in_progress, completed, delayed)
   * @returns {Promise<object>} Service order đã cập nhật
   */
  updateServiceOrderStatus: async (orderId, status) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    })
  },

  /**
   * Phân công kỹ thuật viên cho phiếu dịch vụ
   * @param {number} orderId - ID của service order
   * @param {number} technicianId - ID của kỹ thuật viên
   * @returns {Promise<object>} Service order đã phân công
   */
  assignTechnician: async (orderId, technicianId) => {
    const techId = typeof technicianId === 'number' ? technicianId : parseInt(technicianId)
    if (isNaN(techId) || techId <= 0) {
      throw new Error(`Invalid technician ID: ${technicianId}`)
    }
    
    console.log('[maintenanceAPI] assignTechnician request:', { orderId, technicianId: techId })
    
    try {
      const response = await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}/assign-technician`, {
        method: 'PUT',
        body: JSON.stringify({ technicianId: techId })
      })
      
      console.log('[maintenanceAPI] assignTechnician response:', response)
      return response
    } catch (error) {
      console.error('[maintenanceAPI] assignTechnician error:', error)
      if (error.message && error.message.includes('HTTP 400')) {
        const errorMessage = error.response?.data || error.message || 'Lỗi phân công kỹ thuật viên'
        throw new Error(errorMessage)
      }
      throw error
    }
  },

  /**
   * Hoàn thành phiếu dịch vụ
   * @param {number} orderId - ID của service order
   * @param {object} completionData - Dữ liệu hoàn thành
   * @returns {Promise<object>} Service order đã hoàn thành
   */
  completeServiceOrder: async (orderId, completionData) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}/complete`, {
      method: 'PUT',
      body: JSON.stringify(completionData)
    })
  },

  /**
   * Cập nhật tổng tiền của phiếu dịch vụ
   * @param {number} orderId - ID của service order
   * @param {number} totalAmount - Tổng tiền
   * @returns {Promise<object>} Service order đã cập nhật
   */
  updateServiceOrderAmount: async (orderId, totalAmount) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}/amount`, {
      method: 'PUT',
      body: JSON.stringify({ totalAmount })
    })
  },

  /**
   * Lấy danh sách phiếu dịch vụ của kỹ thuật viên
   * @param {number} technicianId - ID của kỹ thuật viên
   * @returns {Promise<Array>} Danh sách service orders
   */
  getServiceOrdersByTechnician: async (technicianId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/technician/${technicianId}`)
  },

  /**
   * Xác nhận lịch hẹn (pending → confirmed)
   * @param {number} appointmentId - ID của lịch hẹn
   * @returns {Promise<object>} Lịch hẹn đã xác nhận
   */
  confirmAppointment: async (appointmentId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/appointments/${appointmentId}/confirm`, {
      method: 'PUT'
    })
  },

  /**
   * Hủy lịch hẹn
   * @param {number} appointmentId - ID của lịch hẹn
   * @returns {Promise<object>} Lịch hẹn đã hủy
   */
  cancelAppointment: async (appointmentId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/appointments/${appointmentId}/cancel`, {
      method: 'PUT'
    })
  },

  /**
   * Hoàn thành lịch hẹn
   * @param {number} appointmentId - ID của lịch hẹn
   * @returns {Promise<object>} Lịch hẹn đã hoàn thành
   */
  completeAppointment: async (appointmentId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/appointments/${appointmentId}/complete`, {
      method: 'PUT'
    })
  },

  /**
   * Lấy danh sách lịch hẹn theo trạng thái
   * @param {string} status - Trạng thái cần lọc
   * @returns {Promise<Array>} Danh sách lịch hẹn
   */
  getAppointmentsByStatus: async (status) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/appointments/status/${status}`)
  },

  /**
   * Tiếp nhận lịch hẹn và tạo phiếu dịch vụ (confirmed → received + tạo service order)
   * @param {number} appointmentId - ID của lịch hẹn
   * @returns {Promise<object>} Lịch hẹn đã tiếp nhận và service order đã tạo
   */
  receiveAppointment: async (appointmentId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/appointments/${appointmentId}/receive`, {
      method: 'PUT'
    })
  },

  /**
   * Lấy danh sách kỹ thuật viên từ Maintenance Service
   * @returns {Promise<Array>} Danh sách kỹ thuật viên
   */
  getTechnicians: async () => {
    return await apiCall(`${API_BASE_URLS.maintenance}/technicians`)
  },

  /**
   * Lấy thông tin chi tiết kỹ thuật viên
   * @param {number} technicianId - ID của kỹ thuật viên
   * @returns {Promise<object>} Thông tin kỹ thuật viên
   */
  getTechnician: async (technicianId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/technicians/${technicianId}`)
  },

  /**
   * Lấy danh sách bản ghi nhân viên từ Maintenance Service
   * @returns {Promise<Array>} Danh sách staff records
   */
  getStaffRecords: async () => {
    return await apiCall(`${API_BASE_URLS.maintenance}/staffs`)
  },

  /**
   * Lấy bản ghi nhân viên theo user ID
   * @param {number} userId - ID của user
   * @returns {Promise<object>} Thông tin staff record
   */
  getStaffRecordByUserId: async (userId) => {
    const id = typeof userId === 'number' ? userId : parseInt(userId, 10)
    if (Number.isNaN(id) || id <= 0) {
      throw new Error(`Invalid userId: ${userId}`)
    }
    return await apiCall(`${API_BASE_URLS.maintenance}/staffs/user/${id}`)
  },

  /**
   * Lấy checklist của phiếu dịch vụ
   * @param {number} orderId - ID của service order
   * @returns {Promise<Array>} Danh sách checklist items
   */
  getServiceOrderChecklist: async (orderId) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}/checklist`)
  },

  /**
   * Tạo checklist cho phiếu dịch vụ
   * @param {number} orderId - ID của service order
   * @param {Array} items - Danh sách các item checklist
   * @returns {Promise<object>} Checklist đã tạo
   */
  createServiceOrderChecklist: async (orderId, items) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}/checklist`, {
      method: 'POST',
      body: JSON.stringify({ items })
    })
  },

  /**
   * Đánh dấu hoàn thành checklist item
   * @param {number} orderId - ID của service order
   * @param {number} checklistId - ID của checklist item
   * @param {string} notes - Ghi chú
   * @param {number} completedBy - ID của người hoàn thành
   * @returns {Promise<object>} Checklist item đã cập nhật
   */
  completeChecklistItem: async (orderId, checklistId, notes, completedBy) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}/checklist/${checklistId}/complete`, {
      method: 'PUT',
      body: JSON.stringify({ notes, completedBy })
    })
  },

  /**
   * Cập nhật checklist item
   * @param {number} orderId - ID của service order
   * @param {number} checklistId - ID của checklist item
   * @param {string} itemName - Tên item
   * @param {string} notes - Ghi chú
   * @returns {Promise<object>} Checklist item đã cập nhật
   */
  updateChecklistItem: async (orderId, checklistId, itemName, notes) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-orders/${orderId}/checklist/${checklistId}`, {
      method: 'PUT',
      body: JSON.stringify({ itemName, notes })
    })
  },

  /**
   * Cập nhật trạng thái checklist item (bao gồm isCompleted)
   * @param {number} checklistId - ID của checklist item
   * @param {boolean} isCompleted - Đã hoàn thành hay chưa
   * @param {string} notes - Ghi chú
   * @param {number} completedBy - ID của người hoàn thành
   * @returns {Promise<object>} Checklist item đã cập nhật
   */
  updateChecklistItemStatus: async (checklistId, isCompleted, notes, completedBy) => {
    return await apiCall(`${API_BASE_URLS.maintenance}/service-checklists/${checklistId}`, {
      method: 'PUT',
      body: JSON.stringify({ 
        isCompleted,
        notes: notes || '',
        completedBy: completedBy || null
      })
    })
  }
}

export default {
  authAPI,
  customerAPI,
  paymentAPI,
  staffAPI,
  maintenanceAPI,
  partsInventoryAPI
}
