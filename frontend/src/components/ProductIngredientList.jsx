import { Table, Button, Badge, Spinner, Alert } from 'react-bootstrap'
import { FiTrash2, FiEdit2 } from 'react-icons/fi'

export default function ProductIngredientList({ ingredients, loading, error, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="text-center py-4">
        <Spinner animation="border" />
      </div>
    )
  }

  if (error) {
    return <Alert variant="danger">{error}</Alert>
  }

  if (!ingredients?.length) {
    return <div className="alert alert-info">No ingredients assigned yet</div>
  }

  const totalIngredientCost = ingredients.reduce((sum, item) => sum + (item.totalCost || 0), 0)

  return (
    <>
      <div className="table-responsive">
        <Table striped bordered hover>
          <thead>
            <tr>
              <th>Ingredient Name</th>
              <th>Quantity</th>
              <th>Unit</th>
              <th>Cost/Unit</th>
              <th>Total Cost</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {ingredients.map((item) => (
              <tr key={item.id}>
                <td>{item.ingredient?.name || 'Unknown'}</td>
                <td>{item.quantity}</td>
                <td>{item.unit}</td>
                <td>${(item.costPerUnit || 0).toFixed(2)}</td>
                <td>${(item.totalCost || 0).toFixed(2)}</td>
                <td>
                  <Button
                    size="sm"
                    variant="warning"
                    onClick={() => onEdit?.(item)}
                    className="me-2"
                  >
                    <FiEdit2 />
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => onDelete?.(item.id)}
                  >
                    <FiTrash2 />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      <div className="alert alert-info mt-3">
        <strong>Total Ingredient Cost: ${totalIngredientCost.toFixed(2)}</strong>
      </div>
    </>
  )
}
