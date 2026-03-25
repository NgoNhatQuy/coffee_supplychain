import { useState, useEffect } from 'react'
import { Container, Row, Col, Button, Alert, Spinner, Form, Card } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { FiPlus, FiSearch } from 'react-icons/fi'
import { productService, categoryService } from '../services/api'
import ProductCard from '../components/ProductCard'
import BulkCategoryDialog from '../components/BulkCategoryDialog'

export default function ProductList() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('')
  const [showBulkCategory, setShowBulkCategory] = useState(false)

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    loadProducts()
  }, [page, search, categoryFilter, availabilityFilter])

  const loadProducts = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        page,
        size: 12,
        search: search || undefined,
        categoryId: categoryFilter || undefined,
        isAvailable: availabilityFilter ? availabilityFilter === 'true' : undefined,
      }
      const response = await productService.getAll(params)
      const pageData = response.data?.data || response.data
      
      // Handle both paginated and non-paginated responses
      let productList = []
      let totalPages = 0
      
      if (pageData?.content && Array.isArray(pageData.content)) {
        // Paginated response (Spring Data Page format)
        productList = pageData.content
        totalPages = pageData.totalPages || 0
      } else if (Array.isArray(pageData)) {
        // Array response
        productList = pageData
        totalPages = 1
      }
      
      setProducts(productList)
      setTotalPages(totalPages)
    } catch (err) {
      setError(err.response?.data?.message || 'Error loading products')
      setProducts([])
    } finally {
      setLoading(false)
    }
  }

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

  const handleShowModal = (product = null) => {
    if (product) {
      navigate(`/admin/products/${product.id}/edit`)
    } else {
      navigate('/admin/products/create')
    }
  }

  const handleCloseModal = () => {
    // No longer needed with routing
  }

  const resetForm = () => {
    // No longer needed with routing
  }

  const handleInputChange = (e) => {
    // No longer needed with routing
  }

  const handleSubmit = async (e) => {
    // No longer needed with routing
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await productService.delete(id)
        setSuccess('Product deleted successfully!')
        loadProducts()
      } catch (err) {
        setError(err.response?.data?.message || 'Error deleting product')
      }
    }
  }

  const handleDuplicate = async (id) => {
    try {
      await productService.duplicate(id)
      setSuccess('Product duplicated successfully!')
      loadProducts()
    } catch (err) {
      setError(err.response?.data?.message || 'Error duplicating product')
    }
  }

  const handleSearchChange = (e) => {
    setSearch(e.target.value)
    setPage(0)
  }

  const handleCategoryFilterChange = (e) => {
    setCategoryFilter(e.target.value)
    setPage(0)
  }

  const handleAvailabilityFilterChange = (e) => {
    setAvailabilityFilter(e.target.value)
    setPage(0)
  }

  const handleClearFilters = () => {
    setSearch('')
    setCategoryFilter('')
    setAvailabilityFilter('')
    setPage(0)
  }

  return (
    <Container className="py-4">
      <Row className="mb-4">
        <Col>
          <h1>Products Management</h1>
        </Col>
        <Col className="text-end">
          <div className="d-flex gap-2 justify-content-end">
            <Button variant="outline-secondary" onClick={() => setShowBulkCategory(true)}>
              Bulk Category
            </Button>
            <Button variant="primary" onClick={() => navigate('/admin/products/create')}>
              <FiPlus /> New Product
            </Button>
          </div>
        </Col>
      </Row>

      {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess(null)} dismissible>{success}</Alert>}

      <Card className="mb-4">
        <Card.Body>
          <Row className="g-3">
            <Col md={4}>
              <Form.Group>
                <Form.Label>Search</Form.Label>
                <div className="input-group">
                  <span className="input-group-text">
                    <FiSearch />
                  </span>
                  <Form.Control
                    placeholder="Search by name, SKU..."
                    value={search}
                    onChange={handleSearchChange}
                  />
                </div>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Category</Form.Label>
                <Form.Select value={categoryFilter} onChange={handleCategoryFilterChange}>
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Availability</Form.Label>
                <Form.Select value={availabilityFilter} onChange={handleAvailabilityFilterChange}>
                  <option value="">All Products</option>
                  <option value="true">Available Only</option>
                  <option value="false">Unavailable Only</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          </div>
        </Card.Body>
      </Card>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" />
        </div>
      ) : products.length === 0 ? (
        <Alert variant="info">No products found</Alert>
      ) : (
        <>
          <Row xs={1} sm={2} lg={3} xl={4} className="g-4">
            {products.map((product) => (
              <Col key={product.id}>
                <ProductCard
                  product={product}
                  onEdit={handleShowModal}
                  onDelete={handleDelete}
                  onDuplicate={handleDuplicate}
                />
              </Col>
            ))}
          </Row>

          <Row className="mt-5">
            <Col className="text-center">
              <div className="btn-group" role="group">
                <Button
                  variant="outline-secondary"
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <Button variant="outline-secondary" disabled>
                  Page {page + 1} of {totalPages}
                </Button>
                <Button
                  variant="outline-secondary"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </Col>
          </Row>
        </>
      )}

      <BulkCategoryDialog
        show={showBulkCategory}
        onClose={() => setShowBulkCategory(false)}
        onSuccess={() => {
          setSuccess('Categories updated successfully')
          loadProducts()
        }}
      />
    </Container>
  )
}
