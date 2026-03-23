import { useState, useEffect } from 'react'
import { Form, Button, Alert, Row, Col } from 'react-bootstrap'
import { ingredientService } from '../services/api'

const UNITS = ['g', 'ml', 'piece', 'kg', 'liter', 'tsp', 'tbsp', 'cup', 'oz']

export default function IngredientSelector({ selectedIngredients = [], onSelect, onClose }) {
  const [ingredients, setIngredients] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState({})

  useEffect(() => {
    loadIngredients()
  }, [])

  useEffect(() => {
    // Convert array to object format
    const selectedObj = {}
    selectedIngredients.forEach((ing) => {
      selectedObj[ing.ingredientId || ing.id] = {
        quantity: ing.quantity || 1,
        unit: ing.unit || 'g',
      }
    })
    setSelected(selectedObj)
  }, [selectedIngredients])

  const loadIngredients = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await ingredientService.getAll()
      const ings = response.data?.data || response.data || []
      setIngredients(Array.isArray(ings) ? ings : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load ingredients')
      setIngredients([])
    } finally {
      setLoading(false)
    }
  }

  const handleToggle = (ingredientId) => {
    setSelected((prev) => {
      const newSelected = { ...prev }
      if (newSelected[ingredientId]) {
        delete newSelected[ingredientId]
      } else {
        newSelected[ingredientId] = { quantity: 1, unit: 'g' }
      }
      return newSelected
    })
  }

  const handleQuantityChange = (ingredientId, quantity) => {
    setSelected((prev) => ({
      ...prev,
      [ingredientId]: {
        ...prev[ingredientId],
        quantity: parseFloat(quantity) || 0,
      },
    }))
  }

  const handleUnitChange = (ingredientId, unit) => {
    setSelected((prev) => ({
      ...prev,
      [ingredientId]: {
        ...prev[ingredientId],
        unit,
      },
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const selectedList = Object.entries(selected).map(([ingredientId, data]) => ({
      ingredientId,
      quantity: data.quantity,
      unit: data.unit,
    }))
    onSelect?.(selectedList)
  }

  if (loading) return <div className="alert alert-info">Loading ingredients...</div>
  if (error) return <Alert variant="danger">{error}</Alert>

  return (
    <Form onSubmit={handleSubmit}>
      <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
        {ingredients.map((ingredient) => (
          <div key={ingredient.id} className="mb-3 p-2 border rounded">
            <Row className="align-items-center">
              <Col md={1}>
                <Form.Check
                  type="checkbox"
                  checked={!!selected[ingredient.id]}
                  onChange={() => handleToggle(ingredient.id)}
                />
              </Col>
              <Col md={5}>
                <strong>{ingredient.name}</strong>
              </Col>
              {selected[ingredient.id] && (
                <>
                  <Col md={3}>
                    <Form.Control
                      type="number"
                      size="sm"
                      min="0"
                      step="0.1"
                      value={selected[ingredient.id].quantity}
                      onChange={(e) => handleQuantityChange(ingredient.id, e.target.value)}
                      placeholder="Qty"
                    />
                  </Col>
                  <Col md={3}>
                    <Form.Select
                      size="sm"
                      value={selected[ingredient.id].unit}
                      onChange={(e) => handleUnitChange(ingredient.id, e.target.value)}
                    >
                      {UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </Form.Select>
                  </Col>
                </>
              )}
            </Row>
          </div>
        ))}
      </div>

      <div className="d-flex gap-2 mt-3">
        <Button variant="primary" type="submit">
          Add Selected
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Form>
  )
}

