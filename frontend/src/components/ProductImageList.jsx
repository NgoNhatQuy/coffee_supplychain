import { Table, Button, Image, Badge, Spinner } from 'react-bootstrap'
import { FiTrash2, FiStar } from 'react-icons/fi'

export default function ProductImageList({ images, loading, onDelete, onSetPrimary }) {
  if (loading) {
    return (
      <div className="text-center py-4">
        <Spinner animation="border" />
      </div>
    )
  }

  if (!images?.length) {
    return <div className="alert alert-info">No images uploaded yet</div>
  }

  return (
    <div className="table-responsive">
      <Table striped bordered hover>
        <thead>
          <tr>
            <th>Preview</th>
            <th>File Name</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {images.map((image) => (
            <tr key={image.id}>
              <td className="text-center" style={{ width: '80px' }}>
                <Image
                  src={image.imageUrl}
                  alt="thumbnail"
                  style={{ maxWidth: '60px', maxHeight: '60px', objectFit: 'cover' }}
                />
              </td>
              <td>{image.fileName || 'Image'}</td>
              <td>
                {image.isPrimary && (
                  <Badge bg="primary">Primary</Badge>
                )}
              </td>
              <td>
                {!image.isPrimary && (
                  <Button
                    size="sm"
                    variant="outline-warning"
                    onClick={() => onSetPrimary?.(image.id)}
                    className="me-2"
                  >
                    <FiStar /> Set as Primary
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() => onDelete?.(image.id)}
                >
                  <FiTrash2 />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  )
}
