import { useState, useEffect } from 'react'
import { Modal, Form, Button, Alert } from 'react-bootstrap'
import { productService } from '../services/api'

const UNITS = ['g', 'ml', 'piece', 'kg', 'liter', 'tsp', 'tbsp', 'cup', 'oz']

export default function EditIngredientModal({ productId, ingredient, show, onClose, onUpdate }) {
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('g')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (ingredient) {
      setQuantity(ingredient.quantity || '')
      setUnit(ingredient.unit || 'g')
    }
  }, [ingredient, show])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await productService.updateIngredient(productId, ingredient.id, {
        quantity: parseFloat(quantity),
        unit,
      })
      onUpdate?.()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ingredient')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal show={show} onHide={onClose} size="sm" centered>
      <Modal.Header closeButton>
        <Modal.Title>Edit {ingredient?.ingredient?.name}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Quantity</Form.Label>
            <Form.Control
              type="number"
              min="0"
              step="0.1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Unit</Form.Label>
            <Form.Select value={unit} onChange={(e) => setUnit(e.target.value)}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <div className="d-flex gap-2">
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update'}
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
