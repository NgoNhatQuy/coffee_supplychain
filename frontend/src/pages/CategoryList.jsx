import { useState, useEffect } from 'react'
import { Container, Row, Col, Button, Table, Modal, Form, Alert, Spinner } from 'react-bootstrap'
import { categoryService } from '../services/api'

export default function CategoryList() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    parentId: '',
    displayOrder: 0,
  })

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await categoryService.getAll()
      let catList = []
      
      // API response format: {success, message, data: [...]}
      const catData = response.data?.data || response.data
      
      if (Array.isArray(catData)) {
        catList = catData
      } else if (catData?.content && Array.isArray(catData.content)) {
        catList = catData.content
      }
      
      setCategories(catList)
    } catch (err) {
      setError(err.response?.data?.message || 'Lỗi khi tải danh mục')
    } finally {
      setLoading(false)
    }
  }

  const handleShowModal = (category = null) => {
    if (category) {
      setEditingId(category.id)
      setFormData({
        name: category.name,
        slug: category.slug,
        description: category.description || '',
        imageUrl: category.imageUrl || '',
        parentId: category.parentId || '',
        displayOrder: category.displayOrder || 0,
      })
    } else {
      resetForm()
    }
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingId(null)
    resetForm()
  }

  const resetForm = () => {
    setFormData({
      name: '',
      slug: '',
      description: '',
      imageUrl: '',
      parentId: '',
      displayOrder: 0,
    })
  }

  const handleInputChange = (e) => {
    const { name, value, type } = e.target
    setFormData({
      ...formData,
      [name]: type === 'number' ? parseInt(value) : value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    try {
      if (editingId) {
        await categoryService.update(editingId, formData)
        setSuccess('Danh mục đã cập nhật thành công!')
      } else {
        await categoryService.create(formData)
        setSuccess('Danh mục đã tạo thành công!')
      }

      handleCloseModal()
      loadCategories()
    } catch (err) {
      setError(err.response?.data?.message || 'Lỗi khi lưu danh mục')
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Bạn có chắc muốn xóa danh mục này?')) {
      try {
        await categoryService.delete(id)
        setSuccess('Danh mục đã xóa thành công!')
        loadCategories()
      } catch (err) {
        setError(err.response?.data?.message || 'Lỗi khi xóa danh mục')
      }
    }
  }

  const renderCategories = (items) => (
    <ul className="list-unstyled ms-4">
      {items.map((category) => (
        <li key={category.id} className="mb-2">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <strong>{category.name}</strong>
              <small className="text-muted ms-2">({category.productCount} sản phẩm)</small>
            </div>
            <div>
              <Button
                size="sm"
                variant="warning"
                onClick={() => handleShowModal(category)}
                className="me-2"
              >
                Sửa
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => handleDelete(category.id)}
              >
                Xóa
              </Button>
            </div>
          </div>
          {category.subcategories && category.subcategories.length > 0 && (
            renderCategories(category.subcategories)
          )}
        </li>
      ))}
    </ul>
  )

  return (
    <Container className="py-4">
      <Row className="mb-4">
        <Col>
          <h1>Quản Lý Danh Mục</h1>
        </Col>
        <Col className="text-end">
          <Button variant="primary" onClick={() => handleShowModal()}>
            + Danh Mục Mới
          </Button>
        </Col>
      </Row>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      {loading ? (
        <div className="text-center">
          <Spinner animation="border" />
        </div>
      ) : (
        <div className="card p-3">
          {categories.length === 0 ? (
            <p className="text-muted">Không tìm thấy danh mục nào</p>
          ) : (
            renderCategories(categories)
          )}
        </div>
      )}

      <Modal show={showModal} onHide={handleCloseModal}>
        <Modal.Header closeButton>
          <Modal.Title>{editingId ? 'Sửa Danh Mục' : 'Danh Mục Mới'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Tên *</Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Slug *</Form.Label>
              <Form.Control
                type="text"
                name="slug"
                value={formData.slug}
                onChange={handleInputChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Mô Tả</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                name="description"
                value={formData.description}
                onChange={handleInputChange}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>URL Hình Ảnh</Form.Label>
              <Form.Control
                type="text"
                name="imageUrl"
                value={formData.imageUrl}
                onChange={handleInputChange}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Danh Mục Cha</Form.Label>
              <Form.Select
                name="parentId"
                value={formData.parentId}
                onChange={handleInputChange}
              >
                <option value="">Không có (Danh mục gốc)</option>
                {categories.map((cat) => (
                  cat.id !== editingId && (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  )
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Thứ Tự Hiển Thị</Form.Label>
              <Form.Control
                type="number"
                name="displayOrder"
                value={formData.displayOrder}
                onChange={handleInputChange}
              />
            </Form.Group>

            <div className="d-flex gap-2">
              <Button variant="primary" type="submit">
                {editingId ? 'Cập Nhật' : 'Tạo Mới'}
              </Button>
              <Button variant="secondary" onClick={handleCloseModal}>
                Hủy
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </Container>
  )
}
