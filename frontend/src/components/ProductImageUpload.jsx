import { useState } from 'react'
import { Form, Button, Alert } from 'react-bootstrap'
import { FiUploadCloud } from 'react-icons/fi'
import { productService } from '../services/api'

export default function ProductImageUpload({ productId, onUploadSuccess, onClose }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result)
      }
      reader.readAsDataURL(selectedFile)
    }
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Please select an image')
      return
    }

    setLoading(true)
    setError(null)

    try {
      await productService.uploadImage(productId, file)
      onUploadSuccess?.()
      setFile(null)
      setPreview(null)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload image')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {error && <Alert variant="danger">{error}</Alert>}

      <Form.Group className="mb-3">
        <Form.Label>Select Image</Form.Label>
        <Form.Control
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={loading}
        />
      </Form.Group>

      {preview && (
        <div className="mb-3">
          <img src={preview} alt="Preview" style={{ maxWidth: '100%', maxHeight: '300px' }} />
        </div>
      )}

      <div className="d-flex gap-2">
        <Button
          variant="primary"
          onClick={handleUpload}
          disabled={!file || loading}
        >
          <FiUploadCloud className="me-2" />
          Upload
        </Button>
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
