import { Card, Badge, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import './ProductCard.css'

export default function ProductCard({ product, onEdit, onDelete, onDuplicate, showActions = true }) {
  const imageUrl = product.images?.[0]?.imageUrl || '/placeholder-product.png'

  return (
    <Card className="product-card h-100">
      <div className="product-image-container">
        <Card.Img
          variant="top"
          src={imageUrl}
          alt={product.name}
          className="product-image"
        />
        {!product.isAvailable && (
          <Badge className="unavailable-badge" bg="danger">
            Unavailable
          </Badge>
        )}
      </div>
      <Card.Body className="d-flex flex-column">
        <Link to={`/admin/products/${product.id}`} className="text-decoration-none">
          <Card.Title className="product-name">{product.name}</Card.Title>
        </Link>
        <Card.Text className="text-muted small">{product.sku}</Card.Text>
        <Card.Text className="product-category">
          {product.category?.name || 'No category'}
        </Card.Text>
        <Card.Text className="product-price">
          ${product.price?.toFixed(2) || '0.00'}
        </Card.Text>
        {product.preparationTime && (
          <Card.Text className="text-muted small">
            ⏱️ {product.preparationTime} min
          </Card.Text>
        )}
        {showActions && (
          <div className="mt-auto d-flex gap-2">
            <Button
              variant="warning"
              size="sm"
              onClick={() => onEdit?.(product)}
              className="flex-grow-1"
            >
              Edit
            </Button>
            <Button
              variant="info"
              size="sm"
              onClick={() => onDuplicate?.(product.id)}
            >
              Copy
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => onDelete?.(product.id)}
            >
              Delete
            </Button>
          </div>
        )}
      </Card.Body>
    </Card>
  )
}
