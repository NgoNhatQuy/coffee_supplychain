import { useState, useEffect } from 'react'
import { Modal, Form, Button, Alert, Table } from 'react-bootstrap'
import { categoryService, productService } from '../services/api'

export default function BulkCategoryDialog({ show, onClose, onSuccess }) {
  const [selectedProducts, setSelectedProducts] = useState({})
  const [category, setCategory] = useState('')
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [allProducts, setAllProducts] = useState([])

  useEffect(() => {
    if (show) {
      loadData()
    }
  }, [show])

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      // Load all products
      const productsResp = await productService.getAll({ page: 0, size: 100 })
      const productList = productsResp.data?.data?.content || productsResp.data?.data || []
      setAllProducts(Array.isArray(productList) ? productList : [])

      // Load categories
      const catsResp = await categoryService.getAll()
      let catList = []
      const catData = catsResp.data?.data || catsResp.data
      if (Array.isArray(catData)) {
        catList = catData
      } else if (catData?.content && Array.isArray(catData.content)) {
        catList = catData.content
      }
      setCategories(catList)
    } catch (err) {
      setError('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectProduct = (productId) => {
    setSelectedProducts((prev) => ({
      ...prev,
      [productId]: !prev[productId],
    }))
  }

  const handleSelectAll = (e) => {
    const newSelected = {}
    if (e.target.checked) {
      allProducts.forEach((p) => {
        newSelected[p.id] = true
      })
    }
    setSelectedProducts(newSelected)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!category) {
      setError('Please select a category')
      return
    }

    const productIds = Object.keys(selectedProducts).filter((pid) => selectedProducts[pid])
    if (productIds.length === 0) {
      setError('Please select at least one product')
      return
    }

    setLoading(true)
    try {
      await productService.bulkCategorize(productIds, category)
      onSuccess?.()
      onClose()
      setSelectedProducts({})
      setCategory('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update categories')
    } finally {
      setLoading(false)
    }
  }

  const selectedCount = Object.values(selectedProducts).filter((v) => v).length

  return (
    <Modal show={show} onHide={onClose} size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>Bulk Assign Category</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Select Category</strong>
            </Form.Label>
            <Form.Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              <option value="">Choose a category...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Select Products ({selectedCount} selected)</strong>
            </Form.Label>
            <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #dee2e6', borderRadius: '4px' }}>
              <Table striped hover size="sm" className="mb-0">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>
                      <Form.Check
                        type="checkbox"
                        onChange={handleSelectAll}
                        checked={selectedCount === allProducts.length && allProducts.length > 0}
                      />
                    </th>
                    <th>Product Name</th>
                    <th>SKU</th>
                  </tr>
                </thead>
                <tbody>
                  {allProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <Form.Check
                          type="checkbox"
                          checked={!!selectedProducts[product.id]}
                          onChange={() => handleSelectProduct(product.id)}
                        />
                      </td>
                      <td>{product.name}</td>
                      <td>{product.sku}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Form.Group>

          <div className="d-flex gap-2">
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Processing...' : 'Assign Category'}
            </Button>
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
          </div>
        </Form>
      </Modal.Body>
    </Modal>
  )
}
