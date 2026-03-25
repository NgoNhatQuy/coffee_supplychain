import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Container, Row, Col, Form, Button, Alert, Spinner, Card } from 'react-bootstrap'
import { FiArrowLeft } from 'react-icons/fi'
import { productService, categoryService } from '../services/api'

const PRODUCT_STATUS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export default function ProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    price: '',
    description: '',
    categoryId: '',
    isAvailable: true,
    preparationTime: '',
    status: 'DRAFT',
  })

  useEffect(() => {
    loadCategories()
    if (isEdit) {
      loadProduct()
    }
  }, [id])

  const loadCategories = async () => {
    try {
      const response = await categoryService.getAll()
      let catList = []
      
      const catData = response.data?.data || response.data
      if (Array.isArray(catData)) {
        catList = catData
      } else if (catData?.content && Array.isArray(catData.content)) {
        catList = catData.content
      }
      
      setCategories(catList)
    } catch (err) {
      console.error('Error loading categories:', err)
      setCategories([])
    }
  }

  const loadProduct = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await productService.getById(id)
      const product = response.data?.data || response.data
      setFormData({
        name: product.name,
        sku: product.sku,
        price: product.price,
        description: product.description || '',
        categoryId: product.category?.id || '',
        isAvailable: product.isAvailable,
        preparationTime: product.preparationTime || '',
        status: product.status || 'DRAFT',
      })
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load product')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const data = {
        ...formData,
        price: parseFloat(formData.price),
        categoryId: formData.categoryId,
        preparationTime: formData.preparationTime ? parseInt(formData.preparationTime) : null,
      }

      if (isEdit) {
        await productService.update(id, data)
        navigate(`/admin/products/${id}`)
      } else {
        const response = await productService.create(data)
        navigate(`/admin/products/${response.data.data.id}`)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Container className="py-4">
        <div className="text-center">
          <Spinner animation="border" />
        </div>
      </Container>
    )
  }

  return (
    <Container className="py-4">
      <Row className="mb-4">
        <Col>
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/products')}
            className="mb-3"
          >
            <FiArrowLeft /> Back
          </Button>
          <h1>{isEdit ? 'Edit Product' : 'Create New Product'}</h1>
        </Col>
      </Row>

      {error && <Alert variant="danger">{error}</Alert>}

      <Row>
        <Col lg={8}>
          <Card>
            <Card.Body>
              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    Product Name <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter product name"
                    required
                    disabled={submitting}
                  />
                </Form.Group>

                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        SKU <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        name="sku"
                        value={formData.sku}
                        onChange={handleInputChange}
                        placeholder="e.g. COFFEE-001"
                        required
                        disabled={isEdit || submitting}
                      />
                      {isEdit && (
                        <Form.Text className="text-muted">SKU cannot be changed after creation</Form.Text>
                      )}
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Price <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="number"
                        name="price"
                        value={formData.price}
                        onChange={handleInputChange}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        required
                        disabled={submitting}
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <Form.Group className="mb-3">
                  <Form.Label>
                    Category <span className="text-danger">*</span>
                  </Form.Label>
                  {categories.length === 0 ? (
                    <div className="alert alert-warning mb-0">
                      <p>No categories available. </p>
                      <a href="/admin/categories" target="_blank" rel="noopener noreferrer">
                        Create one first
                      </a>
                    </div>
                  ) : (
                    <Form.Select
                      name="categoryId"
                      value={formData.categoryId}
                      onChange={handleInputChange}
                      required
                      disabled={submitting}
                    >
                      <option value="">Select a category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </Form.Select>
                  )}
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Enter product description"
                    disabled={submitting}
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Status</Form.Label>
                  <Form.Select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    disabled={submitting}
                  >
                    {PRODUCT_STATUS.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Preparation Time (minutes)</Form.Label>
                  <Form.Control
                    type="number"
                    name="preparationTime"
                    value={formData.preparationTime}
                    onChange={handleInputChange}
                    placeholder="e.g. 5"
                    min="0"
                    disabled={submitting}
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Check
                    type="checkbox"
                    name="isAvailable"
                    label="Available for Sale"
                    checked={formData.isAvailable}
                    onChange={handleInputChange}
                    disabled={submitting}
                  />
                </Form.Group>

                <div className="d-flex gap-2">
                  <Button variant="primary" type="submit" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Spinner as="span" animation="border" size="sm" className="me-2" />
                        Saving...
                      </>
                    ) : (
                      isEdit ? 'Update Product' : 'Create Product'
                    )}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => navigate('/admin/products')}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  )
}
