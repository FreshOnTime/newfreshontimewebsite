import {
  productCardSelect,
  serializeProductCardForUi,
  serializeProductForUi,
  type ProductCardRow,
  type ProductForUi,
} from '@/lib/productSerializer';

const card = (overrides: Partial<ProductCardRow> = {}) =>
  ({
    id: 'product-1',
    name: 'Tomatoes',
    sku: 'TOMATO',
    description: null,
    price: 450,
    discountPercentage: 10,
    stockQty: 4,
    image: null,
    images: ['/uploads/tomato.png'],
    isBundle: false,
    ...overrides,
  }) as ProductCardRow;

const fullProduct = (overrides: Partial<ProductForUi> = {}) =>
  ({
    id: 'product-1',
    name: 'Tomatoes',
    sku: 'TOMATO',
    slug: 'tomatoes',
    description: null,
    price: 450,
    discountPercentage: 0,
    stockQty: 4,
    minStockLevel: 2,
    image: null,
    images: [],
    isFeatured: true,
    isBundle: false,
    attributes: {},
    tags: undefined,
    categoryId: 'cat-1',
    category: { name: 'Vegetables', slug: 'vegetables' },
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-02'),
    ...overrides,
  }) as ProductForUi;

describe('productSerializer', () => {
  it('keeps the card selection narrow', () => {
    expect(productCardSelect).toEqual({
      id: true,
      name: true,
      sku: true,
      description: true,
      price: true,
      discountPercentage: true,
      stockQty: true,
      image: true,
      images: true,
      isBundle: true,
    });
  });

  it('serializes a card with image fallback, money conversion and stock state', () => {
    const result = serializeProductCardForUi(card({ stockQty: 0 }));

    expect(result).toMatchObject({
      _id: 'product-1',
      name: 'Tomatoes',
      image: { url: '/uploads/tomato.png', alt: 'Tomatoes' },
      description: '',
      pricePerBaseQuantity: 450,
      stockQuantity: 0,
      isOutOfStock: true,
      discountPercentage: 10,
      measurementUnit: 'ea',
      isBundle: false,
    });
  });

  it('falls back to the placeholder image when the card has no image', () => {
    const result = serializeProductCardForUi(card({ images: [] }));

    expect(result.image.url).toBe('/placeholder.svg');
  });

  it('serializes the full product and includes its category', () => {
    const result = serializeProductForUi(
      fullProduct({ attributes: { unitOptions: [{ label: '500g', quantity: 500, unit: 'g', price: 225 }] } }),
    );

    expect(result).toMatchObject({
      _id: 'product-1',
      slug: 'tomatoes',
      category: { id: 'cat-1', name: 'Vegetables', slug: 'vegetables' },
      pricePerBaseQuantity: 450,
      lowStockThreshold: 2,
      isFeatured: true,
      isBundle: false,
      isOutOfStock: false,
      tags: [],
    });
    expect(result.unitOptions).toEqual([{ label: '500g', quantity: 500, unit: 'g', price: 225 }]);
  });

  it('drops malformed unit options and defaults the label', () => {
    const result = serializeProductForUi(
      fullProduct({
        attributes: {
          unitOptions: [
            { quantity: 250, unit: 'g', price: 200 },
            { label: 'bad', quantity: -1, unit: 'g', price: 200 },
            { label: 'unknown unit', quantity: 1, unit: 'oz', price: 100 },
            { label: 'free', quantity: 1, unit: 'ea', price: -1 },
          ],
        },
      }),
    );

    expect(result.unitOptions).toEqual([{ label: '250g', quantity: 250, unit: 'g', price: 200 }]);
  });

  it('omits unit options when attributes are empty or invalid', () => {
    expect(serializeProductForUi(fullProduct({ attributes: null })).unitOptions).toBeUndefined();
    expect(serializeProductForUi(fullProduct({ attributes: { unitOptions: 'nope' } })).unitOptions).toBeUndefined();
  });

  it('uses the primary image, then the first gallery image, then the placeholder', () => {
    expect(serializeProductForUi(fullProduct({ image: '/primary.png', images: ['/gallery.png'] })).image.url).toBe('/primary.png');
    expect(serializeProductForUi(fullProduct({ images: ['/gallery.png'] })).image.url).toBe('/gallery.png');
    expect(serializeProductForUi(fullProduct()).image.url).toBe('/placeholder.svg');
  });
});
