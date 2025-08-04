import { Injectable } from '@nestjs/common';
import { Product } from './product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ProductsService {
  private products: Product[] = [
    {
      id: '1',
      name: 'Office Chair',
      description: 'Ergonomic office chair with lumbar support',
      price: 299.99,
      category: 'Furniture',
      imageUrl:
        'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=300&h=300&fit=crop',
      inStock: true,
      sku: 'CHAIR-001',
    },
    {
      id: '2',
      name: 'Wireless Mouse',
      description: 'Bluetooth wireless mouse with precision tracking',
      price: 45.99,
      category: 'Electronics',
      imageUrl:
        'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=300&h=300&fit=crop',
      inStock: true,
      sku: 'MOUSE-001',
    },
    {
      id: '3',
      name: 'Standing Desk',
      description: 'Height adjustable standing desk',
      price: 599.99,
      category: 'Furniture',
      imageUrl:
        'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=300&h=300&fit=crop',
      inStock: true,
      sku: 'DESK-001',
    },
    {
      id: '4',
      name: 'Laptop Stand',
      description: 'Adjustable aluminum laptop stand',
      price: 79.99,
      category: 'Accessories',
      imageUrl:
        'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=300&h=300&fit=crop',
      inStock: true,
      sku: 'STAND-001',
    },
    {
      id: '5',
      name: 'USB-C Hub',
      description: '7-in-1 USB-C hub with multiple ports',
      price: 89.99,
      category: 'Electronics',
      imageUrl:
        'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=300&h=300&fit=crop',
      inStock: false,
      sku: 'HUB-001',
    },
  ];

  findAll(): Product[] {
    return this.products;
  }

  findOne(id: string): Product | undefined {
    return this.products.find((product) => product.id === id);
  }

  findByCategory(category: string): Product[] {
    return this.products.filter(
      (product) => product.category.toLowerCase() === category.toLowerCase(),
    );
  }

  create(createProductDto: CreateProductDto): Product {
    const newProduct: Product = {
      id: uuidv4(),
      ...createProductDto,
      imageUrl:
        createProductDto.imageUrl || 'https://via.placeholder.com/300x300',
      inStock: createProductDto.inStock ?? true,
    };

    this.products.push(newProduct);
    return newProduct;
  }

  search(query: string): Product[] {
    const searchTerm = query.toLowerCase();
    return this.products.filter(
      (product) =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm),
    );
  }
}
