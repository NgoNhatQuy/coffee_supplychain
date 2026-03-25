import { useState, useEffect } from 'react'
import { Form, Button, Alert } from 'react-bootstrap'
import { categoryService } from '../services/api'

export default function TagSelector({ selectedTags = [], onSelect, onClose }) {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState([])

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    setSelected(selectedTags)
  }, [selectedTags])

  const loadCategories = async () => {
    setLoading(true)
    setError(null)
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
      setError(err.response?.data?.message || 'Failed to load tags')
    } finally {
      setLoading(false)
    }
  }

  const handleToggle = (categoryId) => {
    setSelected((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId],
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSelect?.(selected)
  }

  if (loading) return <div className="alert alert-info">Loading tags...</div>
  if (error) return <Alert variant="danger">{error}</Alert>

  return (
    <Form onSubmit={handleSubmit}>
      <div className="mb-3" style={{ maxHeight: '400px', overflowY: 'auto' }}>
        {categories.map((category) => (
          <Form.Check
            key={category.id}
            type="checkbox"
            id={`tag-${category.id}`}
            label={category.name}
            checked={selected.includes(category.id)}
            onChange={() => handleToggle(category.id)}
            className="mb-2"
          />
        ))}
      </div>

      <div className="d-flex gap-2">
        <Button variant="primary" type="submit">
          Apply Tags
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Form>
  )
}
