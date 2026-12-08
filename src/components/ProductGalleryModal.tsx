import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Car, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { getFullImageUrl } from '../services/api';

interface ProductGalleryModalProps {
  product: Product | null;
  initialIndex?: number;
  onClose: () => void;
}

export const ProductGalleryModal: React.FC<ProductGalleryModalProps> = ({
  product,
  initialIndex = 0,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex, product]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'ArrowRight') nextImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, product]);

  if (!product) return null;

  const images =
    product.imageUrls && product.imageUrls.length > 0
      ? product.imageUrls
      : product.imageUrl
        ? [product.imageUrl]
        : [];

  const total = images.length;
  const currentImage = images[currentIndex] || product.imageUrl;

  const prevImage = () => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : total - 1));
  };

  const nextImage = () => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev < total - 1 ? prev + 1 : 0));
  };

  return (
    <div className="modal-overlay gallery-modal-backdrop" onClick={onClose}>
      <div className="gallery-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Gallery Header */}
        <div className="gallery-modal-header">
          <div className="gallery-modal-title-group">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {product.itemType === 'UsedCar' ? (
                <span className="gallery-type-pill car">
                  <Car size={13} /> Used Car Showroom
                </span>
              ) : (
                <span className="gallery-type-pill accessory">
                  <Sparkles size={13} /> Genuine Accessory
                </span>
              )}
              <span className="gallery-counter-pill">
                Photo {total > 0 ? currentIndex + 1 : 0} of {total}
              </span>
            </div>
            <h3 className="gallery-product-title">{product.name}</h3>
            <div className="gallery-product-meta">
              <span className="gallery-meta-rate">
                ₹ {product.price.toLocaleString('en-IN')}
              </span>
              {product.brand && (
                <span className="gallery-meta-brand">
                  &bull; {product.brand}
                </span>
              )}
              <span className="gallery-meta-cat">
                &bull; {product.category}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="gallery-close-btn"
            onClick={onClose}
            title="Close Gallery (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Main Stage View */}
        <div className="gallery-main-stage">
          {total > 1 && (
            <button
              type="button"
              className="gallery-nav-arrow left"
              onClick={prevImage}
              title="Previous Photo (Left Arrow)"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          <div className="gallery-image-viewport">
            {currentImage ? (
              <img
                src={getFullImageUrl(currentImage)}
                alt={`${product.name} - View ${currentIndex + 1}`}
                className="gallery-active-image"
              />
            ) : (
              <div className="gallery-no-image">
                <Car size={48} color="#94a3b8" />
                <span>No high-resolution photos uploaded yet</span>
              </div>
            )}
          </div>

          {total > 1 && (
            <button
              type="button"
              className="gallery-nav-arrow right"
              onClick={nextImage}
              title="Next Photo (Right Arrow)"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>

        {/* Thumbnail Filmstrip Navigation */}
        {total > 1 && (
          <div className="gallery-filmstrip-bar">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                className={`gallery-filmstrip-thumb ${idx === currentIndex ? 'active' : ''}`}
                onClick={() => setCurrentIndex(idx)}
              >
                <img src={getFullImageUrl(img)} alt={`Thumbnail ${idx + 1}`} />
                {idx === 0 && (
                  <span className="filmstrip-cover-tag">Cover</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
