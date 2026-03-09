import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const AUTH_STORAGE_KEY = 'coffeefc_auth'

function getAuthFromStorage() {
  const rawAuth = localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY)

  if (!rawAuth) {
    return null
  }

  try {
    const parsed = JSON.parse(rawAuth)
    if (!parsed?.accessToken) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

function Home() {
  const navigate = useNavigate()
  const [authData] = useState(getAuthFromStorage)

  useEffect(() => {
    if (!authData) {
      navigate('/login')
    }
  }, [authData, navigate])

  const userEmail = authData?.user?.email || 'Không xác định'

  const handleLogout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
    navigate('/login')
  }

  return (
    <main className="container py-5">
      <div className="card shadow-sm">
        <div className="card-body p-4">
          <h1 className="h4 mb-3">Home</h1>
          <p className="mb-2">Đăng nhập thành công.</p>
          <p className="mb-3">
            <strong>Email:</strong> {userEmail}
          </p>
          <button type="button" className="btn btn-outline-dark" onClick={handleLogout}>
            Đăng xuất
          </button>
        </div>
      </div>
    </main>
  )
}

export default Home
