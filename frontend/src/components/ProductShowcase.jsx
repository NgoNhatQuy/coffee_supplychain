import React from 'react'

function ProductShowcase({ onAddToCart = () => {} }) {
  const sample = [
    { id: 1, name: 'Cà phê rang xay', price: 120000 },
    { id: 2, name: 'Cà phê phin', price: 90000 },
  ]

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {sample.map((p) => (
        <div key={p.id} style={{ border: '1px solid #eee', padding: '1rem', borderRadius: 6 }}>
          <h4 style={{ margin: 0 }}>{p.name}</h4>
          <p style={{ margin: '0.5rem 0' }}>{p.price} VND</p>
          <button onClick={() => onAddToCart(p)}>Thêm vào giỏ</button>
        </div>
      ))}
    </div>
  )
}

export default ProductShowcase
