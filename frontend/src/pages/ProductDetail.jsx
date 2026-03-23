import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Alert,
  Spinner,
  Badge,
  Tabs,
  Tab,
  Modal,
  Form,
} from 'react-bootstrap'
import { FiArrowLeft, FiEdit2, FiTrash2 } from 'react-icons/fi'
import { productService, ingredientService } from '../services/api'
import ProductImageList from '../components/ProductImageList'
import ProductImageUpload from '../components/ProductImageUpload'
import ProductIngredientList from '../components/ProductIngredientList'
import IngredientSelector from '../components/IngredientSelector'
import EditIngredientModal from '../components/EditIngredientModal'
import TagSelector from '../components/TagSelector'

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  const [images, setImages] = useState([])
  const [imagesLoading, setImagesLoading] = useState(false)

  const [ingredients, setIngredients] = useState([])
  const [ingredientsLoading, setIngredientsLoading] = useState(false)

  const [showImageUpload, setShowImageUpload] = useState(false)
  const [showIngredientSelector, setShowIngredientSelector] = useState(false)
  const [showEditIngredient, setShowEditIngredient] = useState(false)
  const [editingIngredient, setEditingIngredient] = useState(null)
  const [showTagSelector, setShowTagSelector] = useState(false)

  useEffect(() => {
    loadProduct()
  }, [id])

  useEffect(() => {
    if (product?.id) {
      loadImages()
      loadIngredients()
    }
  }, [product?.id])

  const loadProduct = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await productService.getById(id)
      setProduct(response.data?.data || response.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load product')
    } finally {
      setLoading(false)
    }
  }

  const loadImages = async () => {
    setImagesLoading(true)
    try {
      const response = await productService.getImages(id)
      const imgs = response.data?.data || response.data || []
      setImages(Array.isArray(imgs) ? imgs : [])
    } catch (err) {
      console.error('Error loading images:', err)
      setImages([])
    } finally {
      setImagesLoading(false)
    }
  }

  const loadIngredients = async () => {
    setIngredientsLoading(true)
    try {
      const response = await productService.getIngredients(id)
      const ings = response.data?.data || response.data || []
      setIngredients(Array.isArray(ings) ? ings : [])
    } catch (err) {
      console.error('Error loading ingredients:', err)
      setIngredients([])
    } finally {
      setIngredientsLoading(false)
    }
  }

  const handleDeleteImage = async (imageId) => {
    if (window.confirm('Delete this image?')) {
      try {
        await productService.deleteImage(id, imageId)
        setSuccess('Image deleted successfully')
        loadImages()
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete image')
      }
    }
  }

  const handleSetPrimaryImage = async (imageId) => {
    try {
      await productService.setPrimaryImage(id, imageId)
      setSuccess('Primary image updated')
      loadImages()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to set primary image')
    }
  }

  const handleDeleteIngredient = async (ingredientId) => {
    if (window.confirm('Remove this ingredient?')) {
      try {
        await productService.removeIngredient(id, ingredientId)
        setSuccess('Ingredient removed successfully')
        loadIngredients()
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to remove ingredient')
      }
    }
  }

  const handleAddIngredients = async (ingredientList) => {
    try {
      // Convert from array format to assignIngredients format
      const ingredients = ingredientList.map((ing) => ({
        ingredientId: ing.ingredientId,
        quantity: ing.quantity,
        unit: ing.unit,
      }))
      
      await productService.assignIngredients(id, { ingredients })
      setSuccess('Ingredients added successfully')
      setShowIngredientSelector(false)
      loadIngredients()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add ingredients')
    }
  }

  const handleEditIngredient = (ingredient) => {
    setEditingIngredient(ingredient)
    setShowEditIngredient(true)
  }

  const handleAddTags = async (tagIds) => {
    try {
      await productService.assignTags(id, { tagIds })
      setSuccess('Tags updated successfully')
      setShowTagSelector(false)
      loadProduct()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update tags')
    }
  }

  const handleDeleteProduct = async () => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await productService.delete(id)
        navigate('/admin/products')
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete product')
      }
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

  if (!product) {
    return (
      <Container className="py-4">
        <Alert variant="danger">{error || 'Product not found'}</Alert>
        <Link to="/admin/products">
          <Button variant="secondary">
            <FiArrowLeft /> Back to Products
          </Button>
        </Link>
      </Container>
    )
  }

  const primaryImage = images.find((img) => img.isPrimary)

  return (
    <Container className="py-4">
      <Row className="mb-4">
        <Col>
          <Link to="/admin/products" className="text-decoration-none">
            <Button variant="secondary" size="sm" className="mb-3">
              <FiArrowLeft /> Back
            </Button>
          </Link>
          <h1>{product.name}</h1>
        </Col>
        <Col className="text-end">
          <Link to={`/admin/products/${id}/edit`}>
            <Button variant="primary" className="me-2">
              <FiEdit2 /> Edit
            </Button>
          </Link>
          <Button variant="danger" onClick={handleDeleteProduct}>
            <FiTrash2 /> Delete
          </Button>
        </Col>
      </Row>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Row className="mb-4">
        <Col md={6}>
          {primaryImage && (
            <Card>
              <Card.Img variant="top" src={primaryImage.imageUrl} />
            </Card>
          )}
        </Col>
        <Col md={6}>
          <Card className="h-100">
            <Card.Body>
              <Card.Text>
                <strong>SKU:</strong> {product.sku}
              </Card.Text>
              <Card.Text>
                <strong>Price:</strong> ${product.price?.toFixed(2)}
              </Card.Text>
              <Card.Text>
                <strong>Category:</strong> {product.category?.name || 'N/A'}
              </Card.Text>
              {product.preparationTime && (
                <Card.Text>
                  <strong>Prep Time:</strong> {product.preparationTime} minutes
                </Card.Text>
              )}
              <Card.Text>
                <strong>Status:</strong>{' '}
                {product.status ? (
                  <Badge bg="info">{product.status}</Badge>
                ) : (
                  <Badge bg="secondary">Unknown</Badge>
                )}
              </Card.Text>
              <Card.Text>
                <strong>Availability:</strong>{' '}
                {product.isAvailable ? (
                  <Badge bg="success">Available</Badge>
                ) : (
                  <Badge bg="danger">Unavailable</Badge>
                )}
              </Card.Text>
              {product.tags && product.tags.length > 0 && (
                <Card.Text>
                  <strong>Tags:</strong>
                  <div className="mt-2">
                    {product.tags.map((tag) => (
                      <Badge key={tag.id} bg="secondary" className="me-2">
                        {tag.name}
                      </Badge>
                    ))}
                  </div>
                </Card.Text>
              )}
              <div className="mt-3">
                <Button size="sm" variant="outline-primary" onClick={() => setShowTagSelector(true)}>
                  {product.tags?.length > 0 ? 'Update Tags' : '+ Add Tags'}
                </Button>
              </div>
              {product.description && (
                <Card.Text>
                  <strong>Description:</strong>
                  <p className="mt-2">{product.description}</p>
                </Card.Text>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Tabs defaultActiveKey="images" className="mb-4">
        <Tab eventKey="images" title="Images">
          <Card className="border-top-0">
            <Card.Body>
              <div className="mb-3">
                <Button variant="primary" onClick={() => setShowImageUpload(true)}>
                  + Upload Image
                </Button>
              </div>

              <ProductImageList
                images={images}
                loading={imagesLoading}
                onDelete={handleDeleteImage}
                onSetPrimary={handleSetPrimaryImage}
              />

              <Modal
                show={showImageUpload}
                onHide={() => setShowImageUpload(false)}
                size="lg"
              >
                <Modal.Header closeButton>
                  <Modal.Title>Upload Image</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                  <ProductImageUpload
                    productId={id}
                    onUploadSuccess={() => {
                      setShowImageUpload(false)
                      loadImages()
                      setSuccess('Image uploaded successfully')
                    }}
                    onClose={() => setShowImageUpload(false)}
                  />
                </Modal.Body>
              </Modal>
            </Card.Body>
          </Card>
        </Tab>

        <Tab eventKey="ingredients" title="Ingredients">
          <Card className="border-top-0">
            <Card.Body>
              <div className="mb-3">
                <Button
                  variant="primary"
                  onClick={() => setShowIngredientSelector(true)}
                >
                  + Add Ingredients
                </Button>
              </div>

              <ProductIngredientList
                ingredients={ingredients}
                loading={ingredientsLoading}
                onEdit={handleEditIngredient}
                onDelete={handleDeleteIngredient}
              />

              <Modal
                show={showIngredientSelector}
                onHide={() => setShowIngredientSelector(false)}
                size="lg"
              >
                <Modal.Header closeButton>
                  <Modal.Title>Select Ingredients</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                  <IngredientSelector
                    selectedIngredients={ingredients.map((i) => i.ingredient?.id)}
                    onSelect={handleAddIngredients}
                    onClose={() => setShowIngredientSelector(false)}
                  />
                </Modal.Body>
              </Modal>

              <EditIngredientModal
                productId={id}
                ingredient={editingIngredient}
                show={showEditIngredient}
                onClose={() => setShowEditIngredient(false)}
                onUpdate={loadIngredients}
              />

              <Modal
                show={showTagSelector}
                onHide={() => setShowTagSelector(false)}
                size="lg"
              >
                <Modal.Header closeButton>
                  <Modal.Title>Select Tags</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                  <TagSelector
                    selectedTags={product.tags?.map((tag) => tag.id) || []}
                    onSelect={handleAddTags}
                    onClose={() => setShowTagSelector(false)}
                  />
                </Modal.Body>
              </Modal>
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>
    </Container>
  )
}
